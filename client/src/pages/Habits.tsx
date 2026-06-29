import { useEffect, useState } from "react";
import { CalendarDays, Target } from "lucide-react";
import Layout from "../components/Layout";
import { getHabits } from "../api/habits";
import { formatDurationPartList, getDaysSince } from "../utils/time";
import "../styles/habits.css";

type Habit = { id: number; title: string; start_date: string; relapse_count: number };

function Habits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHabits = async () => {
      try {
        const userId = localStorage.getItem("userId");
        if (!userId) return;
        setHabits(await getHabits(userId));
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };
    loadHabits();
  }, []);

  const totalRelapses = habits.reduce((sum, habit) => sum + habit.relapse_count, 0);

  return (
    <Layout>
      <div className="habits-page">
        <header className="habits-header">
          <div>
            <span className="page-kicker">Текущий фокус</span>
            <h1 className="page-title">Мои привычки</h1>
            <p className="page-description">Все цели, даты старта и текущие серии в одном месте.</p>
          </div>
        </header>

        <section className="habits-overview">
          <article><Target size={18} /><span>Под контролем</span><strong>{habits.length}</strong></article>
          <article><CalendarDays size={18} /><span>Всего срывов</span><strong>{totalRelapses}</strong></article>
        </section>

        {loading ? (
          <div className="loading-state">Загружаем цели...</div>
        ) : habits.length === 0 ? (
          <div className="empty-state"><span><Target size={28} /><br /><br />Пока нет привычек</span></div>
        ) : (
          <div className="habits-grid">
            {habits.map((habit) => {
              const startDate = new Date(habit.start_date);
              const days = getDaysSince(habit.start_date);
              return (
                <article key={habit.id} className="habit-box">
                  <span className="habit-box-label">Текущая серия</span>
                  <h2>{habit.title}</h2>
                  <div className="habit-duration-big duration-lines">
                    {formatDurationPartList(days).map((part) => <span key={part}>{part}</span>)}
                  </div>
                  <div className="habit-days-text">подряд</div>
                  <div className="habit-mini-progress">
                    <span style={{ width: `${Math.min((days / 30) * 100, 100)}%` }} />
                  </div>
                  <div className="habit-stats">
                    <div><span>Срывов</span><strong>{habit.relapse_count}</strong></div>
                    <div><span>Начало</span><strong>{startDate.toLocaleDateString("ru-RU")}</strong></div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      </div>
    </Layout>
  );
}

export default Habits;
