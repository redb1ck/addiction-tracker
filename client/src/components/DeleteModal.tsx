import { AlertTriangle } from "lucide-react";

type Props = { onClose: () => void; onConfirm: () => void };

function DeleteModal({ onClose, onConfirm }: Props) {
  return (
    <div className="modal-overlay confirmation-modal-overlay" onMouseDown={onClose}>
      <div className="delete-modal" onMouseDown={(event) => event.stopPropagation()} role="alertdialog" aria-modal="true">
        <span className="delete-icon"><AlertTriangle size={22} /></span>
        <h2>Удалить цель?</h2>
        <p>История этой цели будет удалена. Отменить действие не получится.</p>
        <div className="delete-actions">
          <button className="cancel-btn" onClick={onClose}>Оставить</button>
          <button className="confirm-delete-btn" onClick={onConfirm}>Удалить</button>
        </div>
      </div>
    </div>
  );
}

export default DeleteModal;
