import { useEffect, useRef, useState } from "react";
import { CalendarDays, X } from "lucide-react";
import "../styles/modal.css";

type Props = {
  onClose: () => void;
  onCreated: (habit: { title: string; start_date: string }) => void | Promise<void>;
};

const formatDateLabel = (value: string) => {
  const [year, month, day] = value.split("-");

  if (!year || !month || !day) return value;

  return `${day}.${month}.${year}`;
};

const getLocalDateInputValue = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const examples = [
  "Сигареты",
  "Лудомания",
  "Алкоголь",
  "Соцсети",
  "Сахар",
  "Фастфуд",
  "Никотин",
  "Вейп",
  "Ставки",
  "Кофеин",
  "Сладкое",
  "Энергетики",
  "Порно",
  "Прокрастинация",
  "Ночные перекусы",
  "Бесконечные видео",
];

const shuffleExamples = () => [...examples].sort(() => Math.random() - 0.5);

function AddHabitModal({ onClose, onCreated }: Props) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [suggestedExamples] = useState(shuffleExamples);
  const [placeholderExample] = useState(() => suggestedExamples[0] || examples[0]);
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState(getLocalDateInputValue());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setError("");

    try {
      await onCreated({ title: title.trim(), start_date: startDate });
    } catch {
      setError("Не удалось создать цель. Проверь подключение и попробуй еще раз.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = title.trim()
    ? examples.filter((item) => item.toLowerCase().startsWith(title.trim().toLowerCase()))
    : suggestedExamples.slice(0, 4);
  const formattedStartDate = formatDateLabel(startDate);

  return (
    <div
      className="modal-overlay add-habit-modal-overlay"
      onMouseDown={(event) => {
        if (modalRef.current && !modalRef.current.contains(event.target as Node)) onClose();
      }}
    >
      <div className="habit-modal" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="new-habit-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Закрыть">
          <X size={18} />
        </button>
        <h1 id="new-habit-title" className="modal-title">Новая цель</h1>
        <p className="modal-subtitle">Выбери, что хочешь контролировать, и укажи дату начала серии.</p>

        <form onSubmit={handleSubmit}>
          <div className="modal-field">
            <label htmlFor="habit-title">Название</label>
            <input
              id="habit-title"
              type="text"
              placeholder={`Например, ${placeholderExample.toLowerCase()}`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={isSubmitting}
              autoFocus
            />
          </div>

          {filtered.length > 0 && (
            <div className="suggestions" aria-label="Популярные варианты">
              {filtered.map((item) => (
                <button type="button" key={item} className="suggestion-item" onClick={() => setTitle(item)}>
                  {item}
                </button>
              ))}
            </div>
          )}

          <div className="modal-field date-field">
            <label htmlFor="habit-start-date">Дата начала</label>
            <div className="date-input-wrap">
              <div className="date-display" aria-hidden="true">
                <CalendarDays size={17} />
                <span>{formattedStartDate}</span>
              </div>
              <input
                id="habit-start-date"
                className="native-date-input"
                type="date"
                value={startDate}
                min="1900-01-01"
                max={getLocalDateInputValue()}
                onChange={(event) => setStartDate(event.target.value)}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {error && <p className="modal-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={onClose} disabled={isSubmitting}>Отмена</button>
            <button type="submit" className="create-btn" disabled={!title.trim() || isSubmitting}>
              {isSubmitting ? "Создаем..." : "Создать цель"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddHabitModal;
