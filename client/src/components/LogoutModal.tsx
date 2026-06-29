type Props = {
  onClose: () => void;
  onConfirm: () => void;
};

function LogoutModal({ onClose, onConfirm }: Props) {
  return (
    <div className="modal-overlay logout-modal-overlay" onMouseDown={onClose}>
      <div
        className="delete-modal logout-modal"
        onMouseDown={(event) => event.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="logout-title"
      >
        <h2 id="logout-title">Точно выйти?</h2>
        <p>Текущая сессия завершится. Войти снова можно будет через Telegram.</p>
        <div className="delete-actions">
          <button className="cancel-btn" onClick={onClose}>Остаться</button>
          <button className="confirm-logout-btn" onClick={onConfirm}>Выйти</button>
        </div>
      </div>
    </div>
  );
}

export default LogoutModal;
