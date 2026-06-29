import { useEffect, useState } from "react";
import { ArrowLeft, Ban, CalendarDays, Clock3, ExternalLink, Globe2, Monitor, Send, Target, Trash2, Unlock, UserRound } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import AdminActionModal from "../components/AdminActionModal";
import api, { API_BASE_URL } from "../api/api";
import "../styles/admin.css";

type Habit = { id: number; title: string; relapse_count: number };

type AdminUser = {
  id: number;
  username: string;
  ip_address: string | null;
  user_agent: string | null;
  last_login: string | null;
  telegram_id: string | null;
  telegram_username: string | null;
  telegram_first_name: string | null;
  telegram_last_name: string | null;
  telegram_photo_url: string | null;
  is_blocked: number | null;
  block_reason: string | null;
  registration_ip: string | null;
  registration_user_agent: string | null;
  created_at: string;
};

type UserData = {
  user: AdminUser;
  habits: Habit[];
};

function getFullName(user: AdminUser) {
  return [user.telegram_first_name, user.telegram_last_name].filter(Boolean).join(" ");
}

function getDisplayName(user: AdminUser) {
  return getFullName(user) || user.telegram_username || user.username;
}

function getTelegramUrl(user: AdminUser) {
  if (user.telegram_username) return `https://t.me/${user.telegram_username}`;
  if (user.telegram_id) return `tg://user?id=${user.telegram_id}`;
  return "";
}

function getAvatarUrl(user: AdminUser) {
  if (user.telegram_id) return `${API_BASE_URL}/telegram/avatar/${user.telegram_id}`;
  return user.telegram_photo_url || "";
}

function AdminAvatar({ user, large = false }: { user: AdminUser; large?: boolean }) {
  const [hasImageError, setHasImageError] = useState(false);
  const displayName = getDisplayName(user);
  const avatarUrl = getAvatarUrl(user);
  const showImage = Boolean(avatarUrl && !hasImageError);

  return (
    <div className={large ? "admin-avatar large" : "admin-avatar"}>
      {showImage ? (
        <img
          src={avatarUrl}
          alt=""
          onError={() => setHasImageError(true)}
        />
      ) : (
        displayName.charAt(0).toUpperCase() || "U"
      )}
    </div>
  );
}

function UserDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<UserData | null>(null);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<"block" | "delete" | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    api.get(`/admin/user/${id}`).then((res) => setData(res.data)).catch(console.error);
  }, [id]);

  if (!data) {
    return <Layout><div className="loading-state">Загружаем профиль...</div></Layout>;
  }

  const fullName = getFullName(data.user);
  const displayName = getDisplayName(data.user);
  const telegramUrl = getTelegramUrl(data.user);
  const blocked = Boolean(data.user.is_blocked);

  const getActionError = (error: unknown) => {
    const responseError = error as { response?: { data?: { error?: string } } };
    return responseError.response?.data?.error || "Не удалось выполнить действие. Проверь, что сервер перезапущен.";
  };

  const handleBlock = async (reason: string) => {
    setActionError("");
    setBusy(true);
    try {
      await api.patch(`/admin/user/${data.user.id}/block`, { blocked: true, reason });
      setData((prev) => prev ? { ...prev, user: { ...prev.user, is_blocked: 1, block_reason: reason } } : prev);
      setModal(null);
    } catch (error) {
      console.error(error);
      setActionError(getActionError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleUnblock = async () => {
    setActionError("");
    setBusy(true);
    try {
      await api.patch(`/admin/user/${data.user.id}/block`, { blocked: false });
      setData((prev) => prev ? { ...prev, user: { ...prev.user, is_blocked: 0, block_reason: "" } } : prev);
    } catch (error) {
      console.error(error);
      setActionError(getActionError(error));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setActionError("");
    setBusy(true);
    try {
      await api.delete(`/admin/user/${data.user.id}`);
      navigate("/admin");
    } catch (error) {
      console.error(error);
      setActionError(getActionError(error));
      setBusy(false);
    }
  };

  const details = [
    { label: "Имя", value: fullName || "Не указано", icon: UserRound },
    { label: "Telegram-ник", value: data.user.telegram_username ? `@${data.user.telegram_username}` : "Не указан", icon: Send },
    { label: "Telegram ID", value: data.user.telegram_id || "Нет данных", icon: Send },
    { label: "IP при регистрации", value: data.user.registration_ip || "Нет данных", icon: Globe2 },
    { label: "Последний IP", value: data.user.ip_address || "Нет данных", icon: Globe2 },
    { label: "Регистрация", value: new Date(data.user.created_at).toLocaleString("ru-RU"), icon: CalendarDays },
    { label: "Последний вход", value: data.user.last_login ? new Date(data.user.last_login).toLocaleString("ru-RU") : "Нет данных", icon: Clock3 },
  ];

  return (
    <Layout>
      <div className="admin-page">
        <Link className="admin-back" to="/admin"><ArrowLeft size={16} /> Все пользователи</Link>

        <header className={blocked ? "user-details-header blocked" : "user-details-header"}>
          <AdminAvatar user={data.user} large />
          <div>
            <span className="page-kicker">Профиль пользователя #{data.user.id}</span>
            <h1>{displayName}</h1>
            <p>
              {telegramUrl ? (
                <a href={telegramUrl} target="_blank" rel="noreferrer">
                  {data.user.telegram_username ? `@${data.user.telegram_username}` : `Telegram ID ${data.user.telegram_id}`}
                  <ExternalLink size={14} />
                </a>
              ) : data.user.username}
            </p>
            {blocked && <span className="admin-status blocked">Заблокирован</span>}
            {blocked && data.user.block_reason && <small className="admin-block-reason detail">{data.user.block_reason}</small>}
          </div>
          <div className="user-detail-actions">
            <button
              type="button"
              className={blocked ? "admin-action-btn unblock" : "admin-action-btn block"}
              onClick={() => {
                setActionError("");
                if (blocked) {
                  handleUnblock();
                } else {
                  setModal("block");
                }
              }}
              disabled={busy}
            >
              {blocked ? <Unlock size={15} /> : <Ban size={15} />}
              {blocked ? "Разблокировать" : "Блокировать"}
            </button>
            <button
              type="button"
              className="admin-action-btn delete"
              onClick={() => {
                setActionError("");
                setModal("delete");
              }}
              disabled={busy}
            >
              <Trash2 size={15} />
              Удалить
            </button>
          </div>
        </header>

        <section className="user-details-grid">
          {details.map(({ label, value, icon: Icon }) => (
            <article key={label}>
              <Icon size={18} />
              <span>{label}</span>
              <strong>{value}</strong>
            </article>
          ))}
        </section>

        <section className="device-card">
          <Monitor size={20} />
          <div><span>Устройство при последнем входе</span><strong>{data.user.user_agent || "Нет данных"}</strong></div>
        </section>

        <div className="admin-section-title">
          <div><span className="page-kicker">Активность</span><h2>Привычки пользователя</h2></div>
          <span>{data.habits.length}</span>
        </div>

        {data.habits.length === 0 ? (
          <div className="empty-state">У пользователя пока нет привычек</div>
        ) : (
          <div className="admin-habits">
            {data.habits.map((habit) => (
              <article key={habit.id}>
                <Target size={18} />
                <strong>{habit.title}</strong>
                <span>Срывов: {habit.relapse_count}</span>
              </article>
            ))}
          </div>
        )}

        {modal && (
          <AdminActionModal
            action={modal}
            userName={displayName}
            busy={busy}
            error={actionError}
            onClose={() => setModal(null)}
            onConfirm={(reason) => {
              if (modal === "block") {
                handleBlock(reason || "");
              } else {
                handleDelete();
              }
            }}
          />
        )}
      </div>
    </Layout>
  );
}

export default UserDetails;
