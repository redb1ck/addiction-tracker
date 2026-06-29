import { Ban, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";

type Props = {
  action: "block" | "delete";
  userName: string;
  busy?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: (reason?: string) => void;
};

function AdminActionModal({ action, userName, busy = false, error = "", onClose, onConfirm }: Props) {
  const [reason, setReason] = useState("");
  const isBlock = action === "block";

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => event.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [busy, onClose]);

  return (
    <div
      className="admin-modal-overlay"
      onMouseDown={() => !busy && onClose()}
    >
      <div
        className={isBlock ? "admin-modal admin-modal-block" : "admin-modal admin-modal-delete"}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <button className="admin-modal-close" type="button" onClick={onClose} disabled={busy} aria-label="Закрыть">
          <X size={17} />
        </button>

        <span className={isBlock ? "admin-modal-icon block" : "admin-modal-icon delete"}>
          {isBlock ? <Ban size={22} /> : <Trash2 size={22} />}
        </span>

        <span className="admin-modal-kicker">{isBlock ? "Ограничение доступа" : "Удаление пользователя"}</span>
        <h2>{isBlock ? "Заблокировать аккаунт?" : "Удалить пользователя?"}</h2>
        <p>
          {isBlock
            ? `Пользователь ${userName} не сможет войти, пока админ не снимет блокировку.`
            : `Пользователь ${userName}, его привычки и срывы будут удалены из списка.`}
        </p>

        {isBlock && (
          <label className="admin-modal-field">
            <span>Причина блокировки</span>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Например: нарушение правил, спам или подозрительная активность"
              autoFocus
            />
          </label>
        )}

        {error && <div className="admin-modal-error">{error}</div>}

        <div className="admin-modal-actions">
          <button type="button" className="admin-modal-cancel" onClick={onClose} disabled={busy}>
            Отмена
          </button>
          <button
            type="button"
            className={isBlock ? "admin-modal-confirm block" : "admin-modal-confirm delete"}
            onClick={() => onConfirm(reason.trim())}
            disabled={busy || (isBlock && !reason.trim())}
          >
            {isBlock ? "Заблокировать" : "Удалить"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminActionModal;
