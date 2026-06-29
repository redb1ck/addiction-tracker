import { useEffect, useMemo, useState } from "react";
import { CalendarClock, Folder, FolderOpen, History as HistoryIcon, RotateCcw, Target } from "lucide-react";
import Layout from "../components/Layout";
import { getHistory } from "../api/habits";
import type { HistoryItem } from "../types/habit";
import "../styles/history.css";

function History() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFolder, setSelectedFolder] = useState("all");

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const userId = localStorage.getItem("userId");
        if (!userId) return;
        setHistory(await getHistory(userId));
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, []);

  const historyFolders = useMemo(() => {
    const folders = new Map<number, { habitId: number; title: string; count: number; latestDate: string }>();

    history.forEach((item) => {
      const existing = folders.get(item.habit_id);

      if (!existing) {
        folders.set(item.habit_id, {
          habitId: item.habit_id,
          title: item.title,
          count: 1,
          latestDate: item.relapse_date,
        });
        return;
      }

      existing.count += 1;

      if (new Date(item.relapse_date).getTime() > new Date(existing.latestDate).getTime()) {
        existing.latestDate = item.relapse_date;
      }
    });

    return Array.from(folders.values()).sort(
      (first, second) => new Date(second.latestDate).getTime() - new Date(first.latestDate).getTime()
    );
  }, [history]);

  const uniqueHabits = historyFolders.length;
  const latestEvent = history[0]?.relapse_date;
  const visibleHistory =
    selectedFolder === "all"
      ? history
      : history.filter((item) => String(item.habit_id) === selectedFolder);
  const selectedFolderTitle =
    selectedFolder === "all"
      ? "Все события"
      : historyFolders.find((folder) => String(folder.habitId) === selectedFolder)?.title || "Папка";

  return (
    <Layout>
      <div className="history-page">
        <header className="history-header">
          <div>
            <span className="page-kicker">Хронология</span>
            <h1 className="page-title">История</h1>
            <p className="page-description">События помогают увидеть путь целиком, без оценок и самокритики.</p>
          </div>
          <span className="history-count">{history.length} событий</span>
        </header>

        <section className="history-summary">
          <article>
            <span className="history-summary-icon"><HistoryIcon size={18} /></span>
            <div><span>Всего событий</span><strong>{history.length}</strong></div>
          </article>
          <article>
            <span className="history-summary-icon warning"><Target size={18} /></span>
            <div><span>Затронуто привычек</span><strong>{uniqueHabits}</strong></div>
          </article>
          <article className="history-latest">
            <span className="history-summary-icon"><CalendarClock size={18} /></span>
            <div><span>Последнее событие</span><strong>{latestEvent ? new Date(latestEvent).toLocaleString("ru-RU") : "Пока нет"}</strong></div>
          </article>
        </section>

        {loading ? (
          <div className="loading-state">Загружаем историю...</div>
        ) : history.length === 0 ? (
          <div className="empty-state"><span><HistoryIcon size={28} /><br /><br />История пока пуста</span></div>
        ) : (
          <section className="history-library">
            <aside className="history-folders" aria-label="Папки истории">
              <button
                type="button"
                className={`history-folder ${selectedFolder === "all" ? "active" : ""}`}
                onClick={() => setSelectedFolder("all")}
              >
                <span className="history-folder-icon">
                  {selectedFolder === "all" ? <FolderOpen size={18} /> : <Folder size={18} />}
                </span>
                <span>
                  <strong>Все события</strong>
                  <small>{history.length} записей</small>
                </span>
              </button>

              {historyFolders.map((folder) => {
                const folderKey = String(folder.habitId);
                const isActive = selectedFolder === folderKey;

                return (
                  <button
                    key={folder.habitId}
                    type="button"
                    className={`history-folder ${isActive ? "active" : ""}`}
                    onClick={() => setSelectedFolder(folderKey)}
                  >
                    <span className="history-folder-icon">
                      {isActive ? <FolderOpen size={18} /> : <Folder size={18} />}
                    </span>
                    <span>
                      <strong>{folder.title}</strong>
                      <small>{folder.count} записей</small>
                    </span>
                  </button>
                );
              })}
            </aside>

            <div className="history-folder-view">
              <div className="history-folder-head">
                <div>
                  <span>Папка</span>
                  <strong>{selectedFolderTitle}</strong>
                </div>
                <small>{visibleHistory.length} событий</small>
              </div>

              <div className="timeline">
                {visibleHistory.map((item) => (
                  <article key={item.id} className="timeline-card">
                    <span className="timeline-icon"><RotateCcw size={17} /></span>
                    <div>
                      <span className="event-type">Срыв отмечен</span>
                      <div className="event-title">{item.title}</div>
                      <p>Серия началась заново. Следующий день уже считается.</p>
                    </div>
                    <time className="event-date">{new Date(item.relapse_date).toLocaleString("ru-RU")}</time>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}

export default History;
