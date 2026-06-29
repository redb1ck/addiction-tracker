import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Activity, Award, RotateCcw, Target } from "lucide-react";
import api from "../api/api";
import Layout from "../components/Layout";
import { formatDurationPartList, formatDurationParts } from "../utils/time";
import "../styles/stats.css";

interface StatisticsData {
  bestRecord: number;
  currentRecord: number;
  relapses: number;
  activeHabits: number;
}

function DurationLines({ days }: { days: number }) {
  return (
    <span className="duration-lines">
      {formatDurationPartList(days).map((part) => (
        <span key={part}>{part}</span>
      ))}
    </span>
  );
}

const milestoneGoals = [1, 7, 14, 21, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330, 365];

const getMilestoneBounds = (currentDays: number) => {
  const nextGoal = milestoneGoals.find((goal) => goal > currentDays);

  if (nextGoal) {
    const previousGoal = [...milestoneGoals]
      .reverse()
      .find((goal) => goal <= currentDays) ?? 0;

    return { previousGoal, nextGoal };
  }

  const previousGoal = Math.floor(currentDays / 365) * 365;
  return {
    previousGoal,
    nextGoal: previousGoal + 365,
  };
};

function Statistics() {
  const [stats, setStats] = useState<StatisticsData>({
    bestRecord: 0,
    currentRecord: 0,
    relapses: 0,
    activeHabits: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStatistics = async () => {
      try {
        const userId = localStorage.getItem("userId");
        const response = await api.get(`/statistics/${userId}`);
        setStats(response.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    loadStatistics();
  }, []);

  if (loading) {
    return <Layout><div className="loading-state">Собираем статистику...</div></Layout>;
  }

  const { previousGoal, nextGoal } = getMilestoneBounds(stats.currentRecord);
  const goalSpan = Math.max(nextGoal - previousGoal, 1);
  const progress = Math.min(
    Math.max(((stats.currentRecord - previousGoal) / goalSpan) * 100, 0),
    100
  );
  const leftToGoal = Math.max(nextGoal - stats.currentRecord, 0);

  const metrics: Array<{ label: string; value: ReactNode; icon: typeof Award }> = [
    { label: "Лучший результат", value: <DurationLines days={stats.bestRecord} />, icon: Award },
    { label: "Срывов", value: stats.relapses, icon: RotateCcw },
    { label: "Активных целей", value: stats.activeHabits, icon: Target },
  ];

  return (
    <Layout>
      <div className="stats-page">
        <header className="stats-header">
          <span className="page-kicker">Картина целиком</span>
          <h1 className="page-title">Статистика</h1>
          <p className="page-description">Цифры не оценивают тебя. Они помогают заметить движение.</p>
        </header>

        <section className="streak-card">
          <div className="streak-copy">
            <span className="streak-label"><Activity size={15} /> Текущая серия</span>
            <div className="streak-duration"><DurationLines days={stats.currentRecord} /></div>
            <div className="streak-days">дней подряд</div>
            <p>Каждый новый день увеличивает серию и приближает следующую отметку.</p>
          </div>
          <div
            className="streak-ring"
            style={{ "--progress": `${progress * 3.6}deg` } as CSSProperties}
          >
            <div><strong>{Math.round(progress)}%</strong></div>
          </div>
        </section>

        <section className="stats-row">
          {metrics.map(({ label, value, icon: Icon }) => (
            <article className="metric-card" key={label}>
              <Icon size={18} />
              <span>{label}</span>
              <h3>{value}</h3>
            </article>
          ))}
        </section>

        <section className="goal-card-modern">
          <div>
            <span className="goal-title">Следующая отметка</span>
            <h2><DurationLines days={nextGoal} /></h2>
            <p>Осталось {formatDurationParts(leftToGoal)}</p>
          </div>
          <strong>{Math.round(progress)}%</strong>
          <div className="goal-progress-modern"><div className="goal-progress-fill" style={{ width: `${progress}%` }} /></div>
        </section>
      </div>
    </Layout>
  );
}

export default Statistics;
