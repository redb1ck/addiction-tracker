import { RotateCcw, Trash2 } from "lucide-react";
import { getDaysSince } from "../utils/time";
import "../styles/card.css";

type Props = {
  id: number;
  title: string;
  start_date: string;
  onDelete: () => void;
  onRelapse: (id: number) => void;
  animationState?: "entering" | "removing";
};

const plural = (value: number, forms: [string, string, string]) => {
  const abs = Math.abs(value) % 100;
  const last = abs % 10;

  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
};

const buildDurationRows = (totalDays: number) => {
  let rest = Math.max(0, Math.floor(totalDays));
  const years = Math.floor(rest / 365);
  rest %= 365;
  const months = Math.floor(rest / 30);
  rest %= 30;
  const weeks = Math.floor(rest / 7);
  const days = rest % 7;

  const rows = [
    years
      ? {
          key: "years",
          value: years,
          label: plural(years, ["год", "года", "лет"]),
        }
      : null,
    months
      ? {
          key: "months",
          value: months,
          label: plural(months, ["месяц", "месяца", "месяцев"]),
        }
      : null,
    weeks
      ? {
          key: "weeks",
          value: weeks,
          label: plural(weeks, ["неделя", "недели", "недель"]),
        }
      : null,
    days || totalDays === 0
      ? {
          key: "days",
          value: days,
          label: plural(days, ["день", "дня", "дней"]),
        }
      : null,
  ].filter(Boolean) as Array<{
    key: string;
    value: number;
    label: string;
  }>;

  return rows.length
    ? rows.slice(0, 3)
    : [
        {
          key: "days",
          value: 0,
          label: "дней",
        },
      ];
};

function HabitCard({ id, title, start_date, onDelete, onRelapse, animationState }: Props) {
  const daysClean = getDaysSince(start_date);
  const durationRows = buildDurationRows(daysClean);

  return (
    <article className={`habit-card ${animationState || ""}`}>
      <div className="habit-card-head">
        <div>
          <h3>{title}</h3>
        </div>
      </div>

      <div className="habit-progress">
        <div className="habit-streak-list" aria-label="Структура серии">
          {durationRows.map((row) => (
            <div className="habit-streak-row" key={row.key}>
              <strong className="habit-streak-value">{row.value}</strong>
              <div className="habit-streak-copy">
                <span className="habit-streak-label">{row.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="habit-actions">
        <button type="button" className="relapse-btn" onClick={() => onRelapse(id)}>
          <RotateCcw size={16} />
          Срыв
        </button>
        <button type="button" className="delete-btn" onClick={onDelete} aria-label={`Удалить ${title}`}>
          <Trash2 size={16} />
          Удалить
        </button>
      </div>
    </article>
  );
}

export default HabitCard;
