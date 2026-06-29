import { useEffect, useState } from "react";
import {
  Archive,
  Activity,
  Ban,
  CheckCheck,
  ChevronDown,
  Clock3,
  ExternalLink,
  MessageSquareText,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Unlock,
  UserRound,
  Wifi,
  WifiOff,
} from "lucide-react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import AdminActionModal from "../components/AdminActionModal";
import api, { API_BASE_URL } from "../api/api";
import "../styles/admin.css";

type User = {
  id: number;
  username: string;
  created_at: string;
  ip_address: string | null;
  last_login: string | null;
  telegram_id: string | null;
  telegram_username: string | null;
  telegram_first_name: string | null;
  telegram_last_name: string | null;
  telegram_photo_url: string | null;
  is_blocked: number | null;
  block_reason: string | null;
  habits_count: number;
};

type FeedbackStatus = "new" | "read" | "archived";

type Feedback = {
  id: number;
  userId: number;
  userName: string;
  message: string;
  rating: number | null;
  status: FeedbackStatus;
  adminReply: string;
  repliedAt: string | null;
  createdAt: string;
};

type UserIdentity = {
  username: string;
  telegram_id: string | null;
  telegram_username: string | null;
  telegram_first_name: string | null;
  telegram_last_name: string | null;
  telegram_photo_url: string | null;
};

type PresenceUser = {
  id: number;
  username: string;
  telegram_id: string | null;
  telegram_username: string | null;
  telegram_first_name: string | null;
  telegram_last_name: string | null;
  telegram_photo_url: string | null;
  ip_address: string | null;
  last_login: string | null;
  last_seen_at: string | null;
  session_started_at: string | null;
  is_online: boolean;
};

function getDisplayName(user: UserIdentity) {
  const fullName = [user.telegram_first_name, user.telegram_last_name].filter(Boolean).join(" ");
  return fullName || user.telegram_username || user.username;
}

function getInitial(user: UserIdentity) {
  return getDisplayName(user).charAt(0).toUpperCase() || "U";
}

function getTelegramUrl(user: User) {
  if (user.telegram_username) return `https://t.me/${user.telegram_username}`;
  if (user.telegram_id) return `tg://user?id=${user.telegram_id}`;
  return "";
}

function getAvatarUrl(user: UserIdentity) {
  if (user.telegram_id) return `${API_BASE_URL}/telegram/avatar/${user.telegram_id}`;
  return user.telegram_photo_url || "";
}

function AdminAvatar({ user }: { user: UserIdentity }) {
  const [hasImageError, setHasImageError] = useState(false);
  const avatarUrl = getAvatarUrl(user);
  const showImage = Boolean(avatarUrl && !hasImageError);

  return (
    <div className="admin-avatar">
      {showImage ? (
        <img
          src={avatarUrl}
          alt=""
          onError={() => setHasImageError(true)}
        />
      ) : (
        getInitial(user)
      )}
    </div>
  );
}

function Admin() {
  const [users, setUsers] = useState<User[]>([]);
  const [feedbackItems, setFeedbackItems] = useState<Feedback[]>([]);
  const [presenceUsers, setPresenceUsers] = useState<PresenceUser[]>([]);
  const [presenceCheckedAt, setPresenceCheckedAt] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedbackBusyId, setFeedbackBusyId] = useState<number | null>(null);
  const [feedbackReplyId, setFeedbackReplyId] = useState<number | null>(null);
  const [feedbackReply, setFeedbackReply] = useState("");
  const [isUsersOpen, setIsUsersOpen] = useState(false);
  const [isPresenceOpen, setIsPresenceOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [modal, setModal] = useState<{ action: "block" | "delete"; user: User } | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/admin/users"),
      api.get("/admin/feedback"),
      api.get("/admin/presence"),
    ])
      .then(([usersResponse, feedbackResponse, presenceResponse]) => {
        setUsers(usersResponse.data);
        setFeedbackItems(feedbackResponse.data);
        setPresenceUsers(presenceResponse.data.users);
        setPresenceCheckedAt(presenceResponse.data.checked_at);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const refreshPresence = () => {
      api.get("/admin/presence")
        .then((response) => {
          setPresenceUsers(response.data.users);
          setPresenceCheckedAt(response.data.checked_at);
        })
        .catch(console.error);
    };

    const intervalId = window.setInterval(refreshPresence, 10_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const onlineUsers = presenceUsers.filter((user) => user.is_online);

  const filteredUsers = users.filter((user) => {
    const query = search.toLowerCase();
    return [
      user.username,
      user.telegram_username,
      user.telegram_first_name,
      user.telegram_last_name,
      user.telegram_id,
      user.ip_address,
    ].some((value) => String(value || "").toLowerCase().includes(query));
  });

  const updateUser = (userId: number, patch: Partial<User>) => {
    setUsers((prev) => prev.map((user) => user.id === userId ? { ...user, ...patch } : user));
  };

  const getActionError = (error: unknown) => {
    const responseError = error as { response?: { data?: { error?: string } } };
    return responseError.response?.data?.error || "Не удалось выполнить действие. Проверь, что сервер перезапущен.";
  };

  const handleBlock = async (user: User, reason: string) => {
    setActionError("");
    setBusyId(user.id);
    try {
      await api.patch(`/admin/user/${user.id}/block`, { blocked: true, reason });
      updateUser(user.id, { is_blocked: 1, block_reason: reason });
      setModal(null);
    } catch (error) {
      console.error(error);
      setActionError(getActionError(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleUnblock = async (user: User) => {
    setActionError("");
    setBusyId(user.id);
    try {
      await api.patch(`/admin/user/${user.id}/block`, { blocked: false });
      updateUser(user.id, { is_blocked: 0, block_reason: "" });
    } catch (error) {
      console.error(error);
      setActionError(getActionError(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (user: User) => {
    setActionError("");
    setBusyId(user.id);
    try {
      await api.delete(`/admin/user/${user.id}`);
      setUsers((prev) => prev.filter((item) => item.id !== user.id));
      setModal(null);
    } catch (error) {
      console.error(error);
      setActionError(getActionError(error));
    } finally {
      setBusyId(null);
    }
  };

  const updateFeedbackStatus = async (feedbackId: number, status: FeedbackStatus) => {
    setFeedbackBusyId(feedbackId);
    try {
      await api.patch(`/admin/feedback/${feedbackId}/status`, { status });
      setFeedbackItems((items) =>
        items.map((item) => item.id === feedbackId ? { ...item, status } : item)
      );
    } catch (error) {
      console.error(error);
    } finally {
      setFeedbackBusyId(null);
    }
  };

  const sendFeedbackReply = async (feedbackId: number) => {
    const reply = feedbackReply.trim();
    if (reply.length < 2) return;

    setFeedbackBusyId(feedbackId);
    try {
      const response = await api.post(`/admin/feedback/${feedbackId}/reply`, { reply });
      setFeedbackItems((items) =>
        items.map((item) =>
          item.id === feedbackId
            ? {
                ...item,
                status: "read",
                adminReply: response.data.adminReply,
                repliedAt: response.data.repliedAt,
              }
            : item
        )
      );
      setFeedbackReplyId(null);
      setFeedbackReply("");
    } catch (error) {
      console.error(error);
    } finally {
      setFeedbackBusyId(null);
    }
  };

  const feedbackStatusLabel: Record<FeedbackStatus, string> = {
    new: "Новый",
    read: "Прочитано",
    archived: "В архиве",
  };

  const formatDateTime = (value: string | null) =>
    value ? new Date(value).toLocaleString("ru-RU") : "Нет данных";

  return (
    <Layout>
      <div className="admin-page">
        <header className="admin-header">
          <div>
            <span className="page-kicker">Панель администратора</span>
            <h1 className="page-title">Пользователи</h1>
            <p className="page-description">Telegram-профили, активность и управление доступом.</p>
          </div>
        </header>

        <section className="admin-summary">
          <article className={isUsersOpen ? "admin-users-summary-card open" : "admin-users-summary-card"}>
            <button
              type="button"
              className="admin-users-summary-toggle"
              aria-expanded={isUsersOpen}
              onClick={() => setIsUsersOpen((open) => !open)}
            >
              <span className="admin-summary-icon"><UserRound size={18} /></span>
              <span className="admin-summary-copy">
                <span>Всего пользователей</span>
                <strong>{users.length}</strong>
              </span>
              <ChevronDown className="admin-summary-chevron" size={20} />
            </button>

            {isUsersOpen && (
              <div className="admin-users-panel">
                <label className="admin-search admin-users-search">
                  <Search size={18} />
                  <input
                    type="search"
                    placeholder="Имя, ник, Telegram ID или IP"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>

                {loading ? (
                  <div className="loading-state">Загружаем пользователей...</div>
                ) : filteredUsers.length === 0 ? (
                  <div className="admin-users-empty">Пользователи не найдены</div>
                ) : (
                  <div className="admin-users">
                    {filteredUsers.map((user) => {
                      const telegramUrl = getTelegramUrl(user);
                      const blocked = Boolean(user.is_blocked);

                      return (
                        <article className={blocked ? "admin-user-card blocked" : "admin-user-card"} key={user.id}>
                          <Link to={`/admin/user/${user.id}`} className="admin-user-avatar-link" aria-label={`Открыть ${getDisplayName(user)}`}>
                            <AdminAvatar user={user} />
                          </Link>
                          <div className="admin-user-main">
                            <Link to={`/admin/user/${user.id}`}><strong>{getDisplayName(user)}</strong></Link>
                            {telegramUrl ? (
                              <a href={telegramUrl} target="_blank" rel="noreferrer">
                                {user.telegram_username ? `@${user.telegram_username}` : `Telegram ID ${user.telegram_id}`}
                                <ExternalLink size={12} />
                              </a>
                            ) : (
                              <span>Ник Telegram не указан</span>
                            )}
                            {blocked && <em>Заблокирован</em>}
                            {blocked && user.block_reason && <small className="admin-block-reason">{user.block_reason}</small>}
                          </div>
                          <Link to={`/admin/user/${user.id}`} className="admin-user-data">
                            <span>Telegram ID<strong>{user.telegram_id || "-"}</strong></span>
                            <span>IP<strong>{user.ip_address || "-"}</strong></span>
                            <span><Clock3 size={13} /> Регистрация<strong>{new Date(user.created_at).toLocaleString("ru-RU")}</strong></span>
                            <span>Привычек<strong>{user.habits_count || 0}</strong></span>
                          </Link>
                          <div className="admin-user-actions">
                            <button
                              type="button"
                              className={blocked ? "admin-action-btn unblock" : "admin-action-btn block"}
                              onClick={() => {
                                setActionError("");
                                if (blocked) {
                                  handleUnblock(user);
                                } else {
                                  setModal({ action: "block", user });
                                }
                              }}
                              disabled={busyId === user.id}
                            >
                              {blocked ? <Unlock size={15} /> : <Ban size={15} />}
                              {blocked ? "Разблокировать" : "Блокировать"}
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn delete"
                              onClick={() => {
                                setActionError("");
                                setModal({ action: "delete", user });
                              }}
                              disabled={busyId === user.id}
                            >
                              <Trash2 size={15} />
                              Удалить
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </article>
          <article><ShieldCheck size={18} /><span>Telegram-аккаунтов</span><strong>{users.filter((user) => user.telegram_id).length}</strong></article>
          <article><Ban size={18} /><span>Заблокировано</span><strong>{users.filter((user) => user.is_blocked).length}</strong></article>
        </section>

        <section className={isPresenceOpen ? "admin-presence-section open" : "admin-presence-section"}>
          <button
            type="button"
            className="admin-presence-toggle"
            aria-expanded={isPresenceOpen}
            onClick={() => setIsPresenceOpen((open) => !open)}
          >
            <span className="admin-summary-icon presence"><Activity size={19} /></span>
            <span className="admin-presence-heading">
              <strong>Онлайн и активность</strong>
              <small>
                {onlineUsers.length} сейчас на сайте
                {presenceCheckedAt ? ` · обновлено ${new Date(presenceCheckedAt).toLocaleTimeString("ru-RU")}` : ""}
              </small>
            </span>
            <span className="admin-online-count">{onlineUsers.length}</span>
            <ChevronDown className="admin-summary-chevron" size={20} />
          </button>

          {isPresenceOpen && (
            <div className="admin-presence-list">
              {loading ? (
                <div className="loading-state">Загружаем активность...</div>
              ) : presenceUsers.length === 0 ? (
                <div className="admin-users-empty">Данных об активности пока нет</div>
              ) : (
                presenceUsers.map((user) => (
                  <article className={user.is_online ? "admin-presence-card online" : "admin-presence-card"} key={user.id}>
                    <Link to={`/admin/user/${user.id}`} className="admin-presence-avatar">
                      <AdminAvatar user={user} />
                      <span className={user.is_online ? "presence-dot online" : "presence-dot"} />
                    </Link>

                    <div className="admin-presence-user">
                      <Link to={`/admin/user/${user.id}`}>{getDisplayName(user)}</Link>
                      <span>{user.telegram_username ? `@${user.telegram_username}` : `Пользователь #${user.id}`}</span>
                    </div>

                    <div className="admin-presence-times">
                      <span>
                        <Clock3 size={14} />
                        <small>{user.is_online ? "На сайте с" : "Последний вход"}</small>
                        <strong>{formatDateTime(user.is_online ? user.session_started_at : user.last_login)}</strong>
                      </span>
                      <span>
                        {user.is_online ? <Wifi size={14} /> : <WifiOff size={14} />}
                        <small>Последняя активность</small>
                        <strong>{formatDateTime(user.last_seen_at)}</strong>
                      </span>
                    </div>

                    <span className={user.is_online ? "admin-presence-status online" : "admin-presence-status"}>
                      {user.is_online ? "На сайте" : "Не в сети"}
                    </span>
                  </article>
                ))
              )}
            </div>
          )}
        </section>

        <section className={isFeedbackOpen ? "admin-feedback-section open" : "admin-feedback-section"}>
          <button
            type="button"
            className="admin-feedback-toggle"
            aria-expanded={isFeedbackOpen}
            onClick={() => setIsFeedbackOpen((open) => !open)}
          >
            <span className="admin-summary-icon"><MessageSquareText size={19} /></span>
            <span className="admin-feedback-heading">
              <strong>Сообщения от пользователей</strong>
              <small>{feedbackItems.filter((item) => item.status === "new").length} новых · {feedbackItems.length} всего</small>
            </span>
            <ChevronDown className="admin-summary-chevron" size={20} />
          </button>

          {isFeedbackOpen && (
            <div className="admin-feedback-list">
              {loading ? (
                <div className="loading-state">Загружаем отзывы...</div>
              ) : feedbackItems.length === 0 ? (
                <div className="admin-users-empty">Отзывов пока нет</div>
              ) : (
                feedbackItems.map((item) => (
                  <article className={`admin-feedback-card status-${item.status}`} key={item.id}>
                    <div className="admin-feedback-card-head">
                      <div>
                        <strong>{item.userName}</strong>
                        <span>Пользователь #{item.userId} · {new Date(item.createdAt).toLocaleString("ru-RU")}</span>
                      </div>
                      <span className={`admin-feedback-status ${item.status}`}>
                        {feedbackStatusLabel[item.status]}
                      </span>
                    </div>

                    {item.rating && (
                      <div className="admin-feedback-rating" aria-label={`Оценка ${item.rating} из 5`}>
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star key={value} size={15} className={value <= item.rating! ? "active" : ""} />
                        ))}
                      </div>
                    )}

                    <p>{item.message}</p>

                    {item.adminReply && (
                      <div className="admin-feedback-reply">
                        <span>Ответ администратора</span>
                        <p>{item.adminReply}</p>
                        {item.repliedAt && <small>{new Date(item.repliedAt).toLocaleString("ru-RU")}</small>}
                      </div>
                    )}

                    {feedbackReplyId === item.id && (
                      <div className="admin-feedback-reply-form">
                        <textarea
                          value={feedbackReply}
                          maxLength={2000}
                          placeholder="Напишите ответ пользователю..."
                          autoFocus
                          onChange={(event) => setFeedbackReply(event.target.value)}
                        />
                        <div>
                          <button
                            type="button"
                            onClick={() => {
                              setFeedbackReplyId(null);
                              setFeedbackReply("");
                            }}
                          >
                            Отмена
                          </button>
                          <button
                            type="button"
                            disabled={feedbackBusyId === item.id || feedbackReply.trim().length < 2}
                            onClick={() => sendFeedbackReply(item.id)}
                          >
                            Ответить
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="admin-feedback-actions">
                      <button
                        type="button"
                        className="feedback-reply-btn"
                        disabled={feedbackBusyId === item.id}
                        onClick={() => {
                          setFeedbackReplyId(item.id);
                          setFeedbackReply(item.adminReply || "");
                        }}
                      >
                        <MessageSquareText size={15} />
                        {item.adminReply ? "Изменить ответ" : "Ответить"}
                      </button>
                      <button
                        type="button"
                        className="feedback-read-btn"
                        disabled={feedbackBusyId === item.id || item.status === "read"}
                        onClick={() => updateFeedbackStatus(item.id, "read")}
                      >
                        <CheckCheck size={15} />
                        Прочитано
                      </button>
                      <button
                        type="button"
                        className="feedback-archive-btn"
                        disabled={feedbackBusyId === item.id || item.status === "archived"}
                        onClick={() => updateFeedbackStatus(item.id, "archived")}
                      >
                        <Archive size={15} />
                        В архив
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          )}
        </section>

        {modal && (
          <AdminActionModal
            action={modal.action}
            userName={getDisplayName(modal.user)}
            busy={busyId === modal.user.id}
            error={actionError}
            onClose={() => setModal(null)}
            onConfirm={(reason) => {
              if (modal.action === "block") {
                handleBlock(modal.user, reason || "");
              } else {
                handleDelete(modal.user);
              }
            }}
          />
        )}
      </div>
    </Layout>
  );
}

export default Admin;
