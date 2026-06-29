import { useEffect, useState } from "react";
import { ArrowUpRight, BadgeDollarSign, Plus, X } from "lucide-react";
import Sidebar from "../components/Sidebar";
import HabitCard from "../components/HabitCard";
import AddHabitModal from "../components/AddHabitModal";
import DeleteModal from "../components/DeleteModal";
import RelapseConfirmModal from "../components/RelapseConfirmModal";
import Toast from "../components/Toast";
import { createHabit, deleteHabit, getHabits, relapseHabit } from "../api/habits";
import "../styles/dashboard.css";

type Habit = {
  id: number;
  title: string;
  start_date: string;
  relapse_count: number;
  created_at: string;
};

const donationAlertsUrl = "https://dalink.to/redb1ck";

function Dashboard() {
  const [showModal, setShowModal] = useState(false);
  const [deleteHabitId, setDeleteHabitId] = useState<number | null>(null);
  const [relapseHabitId, setRelapseHabitId] = useState<number | null>(null);
  const [isRelapseSubmitting, setIsRelapseSubmitting] = useState(false);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [enteringHabitId, setEnteringHabitId] = useState<number | null>(null);
  const [removingHabitId, setRemovingHabitId] = useState<number | null>(null);
  const [isDonateOpen, setIsDonateOpen] = useState(false);
  const [toast, setToast] = useState("");
  const userId = localStorage.getItem("userId");

  useEffect(() => {
    const loadHabits = async () => {
      try {
        if (!userId) return;
        setHabits(await getHabits(userId));
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    };
    loadHabits();
  }, [userId]);

  useEffect(() => {
    if (!isDonateOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsDonateOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isDonateOpen]);

  const handleCreateHabit = async (habit: { title: string; start_date: string }) => {
    try {
      if (!userId) {
        setToast("Сессия не найдена. Войди заново и попробуй создать цель еще раз.");
        window.setTimeout(() => setToast(""), 4200);
        throw new Error("Missing userId");
      }
      const newHabit = await createHabit(userId, habit.title, habit.start_date);
      setHabits((prev) => [newHabit, ...prev]);
      setEnteringHabitId(newHabit.id);
      setShowModal(false);
      setToast(`Привычка «${newHabit.title}» добавлена`);
      window.setTimeout(() => setEnteringHabitId(null), 550);
      window.setTimeout(() => setToast(""), 3200);
    } catch (error) {
      console.log(error);
      if (userId) {
        setToast("Не удалось создать цель. Проверь интернет и попробуй еще раз.");
        window.setTimeout(() => setToast(""), 4200);
      }
      throw error;
    }
  };

  const handleDeleteHabit = async (id: number) => {
    try {
      await deleteHabit(id);
      setDeleteHabitId(null);
      setRemovingHabitId(id);
      window.setTimeout(() => {
        setHabits((prev) => prev.filter((habit) => habit.id !== id));
        setRemovingHabitId(null);
      }, 380);
      setToast("Привычка удалена");
      window.setTimeout(() => setToast(""), 3200);
    } catch (error) {
      console.log(error);
    }
  };

  const handleRelapse = async (id: number) => {
    if (isRelapseSubmitting) return;
    setIsRelapseSubmitting(true);
    try {
      await relapseHabit(id);
      setHabits((prev) =>
        prev.map((habit) =>
          habit.id === id
            ? { ...habit, start_date: new Date().toISOString(), relapse_count: habit.relapse_count + 1 }
            : habit
        )
      );
      setRelapseHabitId(null);
      setToast("Срыв отмечен. Новая серия уже началась.");
      window.setTimeout(() => setToast(""), 3200);
    } catch (error) {
      console.log(error);
      setToast("Не удалось отметить срыв. Попробуйте ещё раз.");
      window.setTimeout(() => setToast(""), 3200);
    } finally {
      setIsRelapseSubmitting(false);
    }
  };

  return (
    <div className="layout">
      <Sidebar />
      <main className="dashboard">
        <section className="dashboard-hero">
          <div>
            <span className="page-kicker">Твой прогресс</span>
            <h1>День за днём.<br />Без лишнего давления.</h1>
            <p>Следи за сериями, замечай закономерности и продолжай двигаться в своём темпе.</p>
          </div>
          <div className="dashboard-hero-actions">
            <button
              type="button"
              className="donate-button"
              aria-label="Открыть окно поддержки проекта"
              onClick={() => setIsDonateOpen(true)}
            >
              <BadgeDollarSign size={19} />
              <span className="donate-label-desktop">Поддержать разработчика</span>
              <span className="donate-label-mobile">Поддержать</span>
            </button>
            <button className="add-btn" onClick={() => setShowModal(true)}>
              <Plus size={18} />
              Добавить привычку
            </button>
          </div>
        </section>

        <section className="overview-grid" aria-label="Краткая статистика">
          <div className="overview-message">
            <span>Фокус дня</span>
            <p>Не идеальный результат, а ещё один осознанный день.</p>
            <ArrowUpRight size={20} />
          </div>
        </section>

        <div className="section-heading">
          <div>
            <span className="page-kicker">Сейчас под контролем</span>
            <h2>Отслеживаемые привычки</h2>
          </div>
        </div>

        {loading ? (
          <div className="loading-state">Загружаем твой прогресс...</div>
        ) : habits.length === 0 ? (
          <div className="dashboard-empty">
            <button
              type="button"
              className="empty-icon"
              aria-label="Добавить первую привычку"
              onClick={() => setShowModal(true)}
            >
              <Plus size={24} />
            </button>
            <div>
              <strong>Здесь появятся твои привычки</strong>
              <span>Добавь первую привычку, чтобы начать отслеживать серию.</span>
            </div>
            <button className="empty-add-btn" onClick={() => setShowModal(true)}>
              <Plus size={17} />
              Добавить привычку
            </button>
          </div>
        ) : (
          <div className="cards-grid">
            {habits.map((habit) => (
              <HabitCard
                key={habit.id}
                {...habit}
                onDelete={() => setDeleteHabitId(habit.id)}
                onRelapse={setRelapseHabitId}
                animationState={
                  habit.id === removingHabitId
                    ? "removing"
                    : habit.id === enteringHabitId
                      ? "entering"
                      : undefined
                }
              />
            ))}
          </div>
        )}
      </main>

      {showModal && <AddHabitModal onClose={() => setShowModal(false)} onCreated={handleCreateHabit} />}
      {deleteHabitId !== null && (
        <DeleteModal onClose={() => setDeleteHabitId(null)} onConfirm={() => handleDeleteHabit(deleteHabitId)} />
      )}
      {relapseHabitId !== null && (
        <RelapseConfirmModal
          habitTitle={habits.find((habit) => habit.id === relapseHabitId)?.title || "эта привычка"}
          isSubmitting={isRelapseSubmitting}
          onClose={() => setRelapseHabitId(null)}
          onConfirm={() => handleRelapse(relapseHabitId)}
        />
      )}
      {isDonateOpen && (
        <div
          className="donate-modal-backdrop"
          role="presentation"
          onClick={() => setIsDonateOpen(false)}
        >
          <div
            className="donate-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="donate-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="donate-modal-close"
              aria-label="Закрыть окно поддержки"
              onClick={() => setIsDonateOpen(false)}
            >
              <X size={20} />
            </button>

            <div className="donate-modal-header">
              <h2 id="donate-modal-title">Поддержать разработчика</h2>
              <p>Если проект оказался полезен, можно поддержать его работу. Средства идут на сервер, поддержку сайта и развитие ИИ-помощника.</p>
            </div>

            <a
              className="donate-link-button"
              href={donationAlertsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Перейти к оплате
              <ArrowUpRight size={18} />
            </a>

            <p className="donate-qr-caption">
              Платежи проходят через DonationAlerts
            </p>

            <div className="donate-purpose-list" aria-label="На что идут донаты">
              <span>Развитие сайта</span>
              <span>ИИ-помощник</span>
              <span>Оплата сервера</span>
              <span>Разработчику на BMW</span>
            </div>

            <p className="donate-safety-text">
              Оплата проходит на защищённой странице DonationAlerts. На этом сайте не хранятся номер карты, телефон и платёжные данные.
            </p>

          </div>
        </div>
      )}
      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </div>
  );
}

export default Dashboard;
