import { useEffect } from "react";
import { RotateCcw, ShieldAlert, X } from "lucide-react";
import "../styles/relapse-modal.css";

type Props = {
  habitTitle: string;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

function RelapseConfirmModal({ habitTitle, isSubmitting, onClose, onConfirm }: Props) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isSubmitting, onClose]);

  return (
    <div
      className="relapse-modal-backdrop"
      onMouseDown={() => !isSubmitting && onClose()}
    >
      <div
        className="relapse-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="relapse-modal-title"
        aria-describedby="relapse-modal-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="relapse-modal-close"
          aria-label="Закрыть окно"
          disabled={isSubmitting}
          onClick={onClose}
        >
          <X size={20} />
        </button>

        <div className="relapse-animation" aria-hidden="true">
          <span className="relapse-pulse-ring relapse-pulse-ring-one" />
          <span className="relapse-pulse-ring relapse-pulse-ring-two" />
          <span className="relapse-animation-icon"><ShieldAlert size={31} /></span>
        </div>

        <span className="relapse-modal-kicker">Остановись на секунду</span>
        <h2 id="relapse-modal-title">Отметить срыв?</h2>
        <p id="relapse-modal-description">
          Текущая серия «{habitTitle}» завершится, а новая начнется с сегодняшнего дня.
          Это действие нельзя отменить.
        </p>

        <div className="relapse-modal-actions">
          <button type="button" className="relapse-cancel-btn" disabled={isSubmitting} onClick={onClose}>
            Нет, продолжить серию
          </button>
          <button type="button" className="relapse-confirm-btn" disabled={isSubmitting} onClick={onConfirm}>
            <RotateCcw size={16} className={isSubmitting ? "is-spinning" : ""} />
            {isSubmitting ? "Отмечаем..." : "Да, отметить срыв"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default RelapseConfirmModal;
