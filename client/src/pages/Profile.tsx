import { useEffect, useRef, useState } from "react";
import { ChevronDown, Home, MessageSquareText, Send, Star, X } from "lucide-react";
import Layout from "../components/Layout";
import Toast from "../components/Toast";
import api, { API_BASE_URL } from "../api/api";
import recoveryIcon from "../assets/photo_5330450513859911161_y.jpg";
import iphoneOpenSite from "../assets/install-guide/iphone-open-site.jpg";
import iphoneShareMenu from "../assets/install-guide/iphone-share-menu.jpg";
import iphoneHomeOption from "../assets/install-guide/iphone-home-option.jpg";
import iphoneConfirmAdd from "../assets/install-guide/iphone-confirm-add.jpg";
import "../styles/profile.css";

type ProfileData = {
  id: number;
  username: string;
  telegram_id: string | null;
  telegram_username: string | null;
  telegram_first_name: string | null;
  telegram_last_name: string | null;
  telegram_photo_url: string | null;
  habits_count: number;
  relapses_count: number;
};

type UserFeedback = {
  id: number;
  userId: number;
  userName: string;
  message: string;
  rating: number | null;
  status: "new" | "read" | "archived";
  adminReply: string;
  repliedAt: string | null;
  createdAt: string;
};

type InstallPlatform = "ios" | "android";

const iosInstallScreens = [
  { src: iphoneOpenSite, highlightClass: "" },
  { src: iphoneShareMenu, highlightClass: "is-share-action" },
  { src: iphoneHomeOption, highlightClass: "is-home-option" },
  { src: iphoneConfirmAdd, highlightClass: "is-confirm-add" },
];

const installSteps: Record<InstallPlatform, Array<{ title: string; text: string }>> = {
  ios: [
    { title: "Откройте сайт в Safari", text: "Перейдите на сайт через Safari на iPhone." },
    { title: "Нажмите «Поделиться»", text: "В нижней панели нажмите квадрат со стрелкой вверх." },
    { title: "Выберите «На экран Домой»", text: "Найдите пункт добавления сайта на главный экран." },
    { title: "Нажмите «Добавить»", text: "Подтвердите название и добавьте иконку." },
  ],
  android: [
    { title: "Откройте сайт в Chrome", text: "Перейдите на сайт через Google Chrome." },
    { title: "Откройте меню", text: "Нажмите три точки в правом верхнем углу." },
    { title: "Выберите добавление", text: "Нажмите «Добавить на главный экран» или «Установить приложение»." },
    { title: "Подтвердите", text: "Нажмите «Добавить» или «Установить» в окне Chrome." },
    { title: "Готово", text: "Иконка сайта появится на главном экране Android." },
  ],
};

function InstallStepVisual({ platform, step }: { platform: InstallPlatform; step: number }) {
  const isAndroid = platform === "android";
  const iosScreen = platform === "ios" ? iosInstallScreens[step] : null;

  if (iosScreen) {
    return (
      <div className="install-screenshot-frame" aria-hidden="true">
        <img src={iosScreen.src} alt="" loading="lazy" />
        {iosScreen.highlightClass && <span className={`install-screenshot-highlight ${iosScreen.highlightClass}`} />}
      </div>
    );
  }

  return (
    <svg className="install-step-svg" viewBox="0 0 150 180" role="img" aria-hidden="true">
      <rect className="install-phone" x="39" y="6" width="72" height="150" rx="21" />
      <rect className="install-screen" x="45" y="18" width="60" height="126" rx="13" />
      <rect className="install-url" x="52" y="29" width="46" height="13" rx="7" />

      {step === 0 && (
        <>
          <path className="install-line" d="M56 62h38M56 78h30M56 94h38" />
          <rect className="install-soft-fill" x="55" y="111" width="40" height="20" rx="7" />
          <path className="install-accent-stroke" d="M66 121h18" />
          {isAndroid && <circle className="install-accent-fill" cx="59" cy="35" r="4" />}
        </>
      )}

      {step === 1 && (
        <>
          <path className="install-line" d="M56 62h38M56 78h30M56 94h38" />
          {isAndroid ? (
            <>
              <circle className="install-accent-fill" cx="94" cy="34" r="2" />
              <circle className="install-accent-fill" cx="94" cy="40" r="2" />
              <circle className="install-accent-fill" cx="94" cy="28" r="2" />
              <circle className="install-highlight" cx="94" cy="34" r="14" />
            </>
          ) : (
            <>
              <rect className="install-bottom-bar" x="45" y="121" width="60" height="23" rx="9" />
              <path className="install-accent-stroke" d="M75 135v-18M67 125l8-8 8 8M64 135h22" />
              <circle className="install-highlight" cx="75" cy="130" r="19" />
            </>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <rect className="install-sheet" x="52" y="50" width="46" height="78" rx="13" />
          <path className="install-line" d="M61 67h28M61 82h28" />
          <rect className="install-soft-fill" x="58" y="96" width="34" height="22" rx="8" />
          <path className="install-accent-stroke" d="M66 107h18M75 98v18" />
          <rect className="install-highlight-box" x="55" y="92" width="40" height="30" rx="9" />
        </>
      )}

      {step === 3 && (
        <>
          <rect className="install-sheet" x="54" y="48" width="42" height="72" rx="13" />
          <rect className="install-app-icon" x="66" y="60" width="18" height="18" rx="6" />
          <path className="install-line" d="M63 93h24" />
          <rect className="install-action" x="61" y="104" width="28" height="13" rx="7" />
          <path d="M68 111h14" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          <rect className="install-highlight-box" x="58" y="101" width="34" height="19" rx="9" />
        </>
      )}

      {step === 4 && (
        <>
          <rect className="install-home-bg" x="45" y="18" width="60" height="126" rx="13" />
          <g transform="translate(55 36)">
            <rect className="install-home-icon muted" width="16" height="16" rx="5" />
            <rect className="install-home-icon muted" x="25" width="16" height="16" rx="5" />
            <rect className="install-home-icon muted" y="27" width="16" height="16" rx="5" />
            <rect className="install-app-icon" x="25" y="27" width="16" height="16" rx="5" />
            <path d="M30 35h6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            <rect className="install-home-icon muted" y="54" width="16" height="16" rx="5" />
            <rect className="install-home-icon muted" x="25" y="54" width="16" height="16" rx="5" />
          </g>
          <circle className="install-highlight" cx="88" cy="71" r="17" />
        </>
      )}
    </svg>
  );
}

function Profile() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState("");
  const [avatarError, setAvatarError] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackRating, setFeedbackRating] = useState<number | null>(null);
  const [feedbackError, setFeedbackError] = useState("");
  const [isFeedbackSending, setIsFeedbackSending] = useState(false);
  const [toast, setToast] = useState("");
  const [myFeedback, setMyFeedback] = useState<UserFeedback[]>([]);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  const [isInstallGuideOpen, setIsInstallGuideOpen] = useState(false);
  const feedbackSendingRef = useRef(false);
  const userId = localStorage.getItem("userId");

  useEffect(() => {
    if (!userId) return;

    const loadProfile = async () => {
      try {
        const response = await api.get(`/profile/${userId}`, { timeout: 6000 });
        setProfile(response.data);
      } catch {
        try {
          const statsResponse = await api.get(`/statistics/${userId}`, { timeout: 6000 });
          setProfile({
            id: Number(userId),
            username: `telegram_${userId}`,
            telegram_id: null,
            telegram_username: null,
            telegram_first_name: null,
            telegram_last_name: null,
            telegram_photo_url: null,
            habits_count: statsResponse.data.activeHabits || 0,
            relapses_count: statsResponse.data.relapses || 0,
          });
          setError("Подробные данные появятся после перезапуска сервера и следующего входа через Telegram.");
        } catch {
          setError("Не удалось загрузить профиль. Проверь, запущен ли сервер.");
        }
      }
    };

    loadProfile();
  }, [userId]);

  useEffect(() => {
    let isMounted = true;

    const loadMyFeedback = async () => {
      try {
        const response = await api.get("/feedback/mine");
        if (!isMounted) return;

        setMyFeedback(response.data);
      } catch {
        if (isMounted) setMyFeedback([]);
      }
    };

    loadMyFeedback();
    const intervalId = window.setInterval(loadMyFeedback, 10000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") loadMyFeedback();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  if (!profile) {
    return (
      <Layout>
        <div className="profile-page">
          <div className="profile-loading-card">
            <div className="profile-loading-pulse" />
            <strong>{error || "Загружаем профиль..."}</strong>
            <span>Данные Telegram и статистика аккаунта</span>
          </div>
        </div>
      </Layout>
    );
  }

  const fullName = [profile.telegram_first_name, profile.telegram_last_name].filter(Boolean).join(" ");
  const telegramAvatarUrl = profile.telegram_id ? `${API_BASE_URL}/telegram/avatar/${profile.telegram_id}` : profile.telegram_photo_url;
  const avatarUrl = !avatarError && telegramAvatarUrl ? telegramAvatarUrl : recoveryIcon;

  const submitFeedback = async (event: React.FormEvent) => {
    event.preventDefault();
    if (feedbackSendingRef.current) return;

    const message = feedback.trim();

    if (message.length < 3) {
      setFeedbackError("Напишите комментарий не короче 3 символов.");
      return;
    }

    feedbackSendingRef.current = true;
    setIsFeedbackSending(true);
    setFeedbackError("");

    try {
      const response = await api.post("/feedback", { message, rating: feedbackRating });
      setMyFeedback((items) => [response.data, ...items]);
      setFeedback("");
      setFeedbackRating(null);
      setIsFeedbackOpen(false);
      setToast("Спасибо! Ваш отзыв отправлен.");
      window.setTimeout(() => setToast(""), 3200);
    } catch (submitError) {
      const responseError = submitError as { response?: { data?: { error?: string } } };
      setFeedbackError(responseError.response?.data?.error || "Не удалось отправить отзыв. Попробуйте ещё раз.");
    } finally {
      feedbackSendingRef.current = false;
      setIsFeedbackSending(false);
    }
  };

  return (
    <Layout>
      <div className="profile-page">
        {error && <div className="profile-notice">{error}</div>}
        <header className="profile-hero">
          <div className="profile-avatar">
            <img
              src={avatarUrl}
              alt=""
              onError={() => setAvatarError(true)}
            />
          </div>
          <div className="profile-identity">
            <span className="page-kicker">Личный аккаунт</span>
            <h1>{fullName || profile.telegram_username || "Пользователь"}</h1>
            <p>{profile.telegram_username ? `@${profile.telegram_username}` : "Telegram-аккаунт подключён"}</p>
          </div>
        </header>

        <section className="profile-feedback-card">
          <span className="profile-feedback-icon"><MessageSquareText size={22} /></span>
          <div className="profile-feedback-copy">
            <h2>Как вам качество сервиса?</h2>
            <p>Ваши комментарии помогают сделать трекер удобнее, понятнее и полезнее. Поделитесь своим мнением, идеей или замечанием — мы используем обратную связь, чтобы улучшать сервис.</p>
          </div>
          <button type="button" onClick={() => setIsFeedbackOpen(true)}>Оставить отзыв</button>
        </section>

        <section className={isInstallGuideOpen ? "profile-install-guide open" : "profile-install-guide"}>
          <button
            type="button"
            className="profile-install-toggle"
            aria-expanded={isInstallGuideOpen}
            onClick={() => setIsInstallGuideOpen((open) => !open)}
          >
            <span className="profile-feedback-icon"><Home size={20} /></span>
            <span>
              <strong>Добавить сайт на главный экран</strong>
              <small>Инструкция для iPhone и Android</small>
            </span>
            <ChevronDown size={20} />
          </button>

          <div className="profile-install-panel" aria-hidden={!isInstallGuideOpen}>
            <div className="profile-install-grid">
              {(["ios", "android"] as InstallPlatform[]).map((platform) => (
                <article className={`install-platform-card ${platform}`} key={platform}>
                  <header>
                    <span>{platform === "ios" ? "iPhone" : "Android"}</span>
                    <h3>{platform === "ios" ? "Safari на iOS" : "Google Chrome"}</h3>
                  </header>
                  <div className="install-steps">
                    {installSteps[platform].map((step, index) => (
                      <section className="install-step" key={step.title}>
                        <div className="install-step-visual">
                          <InstallStepVisual platform={platform} step={index} />
                        </div>
                        <div className="install-step-copy">
                          <small>{index + 1}</small>
                          <strong>{step.title}</strong>
                          <p>{step.text}</p>
                        </div>
                      </section>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={isMessagesOpen ? "profile-messages open" : "profile-messages"}>
          <button
            type="button"
            className="profile-messages-toggle"
            aria-expanded={isMessagesOpen}
            onClick={() => setIsMessagesOpen((open) => !open)}
          >
            <span className="profile-feedback-icon"><MessageSquareText size={20} /></span>
            <span>
              <strong>Мои сообщения</strong>
              <small>{myFeedback.length ? `${myFeedback.length} отправлено` : "Сообщений пока нет"}</small>
            </span>
            <ChevronDown size={20} />
          </button>

          <div className="profile-messages-list" aria-hidden={!isMessagesOpen}>
              {myFeedback.length === 0 ? (
                <p className="profile-messages-empty">Здесь появятся ваши сообщения и ответы администратора.</p>
              ) : (
                myFeedback.map((item) => (
                  <article className="profile-message-card" key={item.id}>
                    <div className="profile-message-head">
                      <span>{new Date(item.createdAt).toLocaleString("ru-RU")}</span>
                      <strong className={`profile-message-status ${item.status}`}>
                        {item.status === "new" ? "Новое" : item.status === "read" ? "Прочитано" : "В архиве"}
                      </strong>
                    </div>
                    {item.rating && (
                      <div className="profile-message-rating">
                        {[1, 2, 3, 4, 5].map((value) => (
                          <Star key={value} size={14} className={value <= item.rating! ? "active" : ""} />
                        ))}
                      </div>
                    )}
                    <p>{item.message}</p>
                    {item.adminReply && (
                      <div className="profile-admin-reply">
                        <span>Ответ администратора</span>
                        <p>{item.adminReply}</p>
                        {item.repliedAt && <small>{new Date(item.repliedAt).toLocaleString("ru-RU")}</small>}
                      </div>
                    )}
                  </article>
                ))
              )}
          </div>
        </section>
      </div>

      {isFeedbackOpen && (
        <div className="profile-feedback-overlay" onMouseDown={() => !isFeedbackSending && setIsFeedbackOpen(false)}>
          <form className="profile-feedback-modal" onSubmit={submitFeedback} onMouseDown={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="profile-feedback-close"
              aria-label="Закрыть"
              disabled={isFeedbackSending}
              onClick={() => setIsFeedbackOpen(false)}
            >
              <X size={18} />
            </button>
            <span className="profile-feedback-modal-icon"><MessageSquareText size={22} /></span>
            <span className="page-kicker">Обратная связь</span>
            <h2>Расскажите, что можно улучшить</h2>
            <p>Можно поделиться идеей, сообщить о проблеме или просто написать впечатление.</p>
            <div className="profile-feedback-rating">
              <span>Оценка сервиса — необязательно</span>
              <div aria-label="Оценка сервиса">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={feedbackRating !== null && value <= feedbackRating ? "active" : ""}
                    aria-label={`${value} из 5`}
                    aria-pressed={feedbackRating === value}
                    onClick={() => setFeedbackRating(value)}
                  >
                    <Star size={21} />
                  </button>
                ))}
              </div>
            </div>
            <textarea
              value={feedback}
              maxLength={2000}
              placeholder="Напишите ваш отзыв..."
              autoFocus
              onChange={(event) => setFeedback(event.target.value)}
            />
            <div className="profile-feedback-meta">
              <span>{feedback.length}/2000</span>
              {feedbackError && <strong>{feedbackError}</strong>}
            </div>
            <div className="profile-feedback-actions">
              <button type="button" className="feedback-cancel" disabled={isFeedbackSending} onClick={() => setIsFeedbackOpen(false)}>Отмена</button>
              <button type="submit" className="feedback-submit" disabled={isFeedbackSending || feedback.trim().length < 3}>
                <Send size={16} />
                {isFeedbackSending ? "Отправляем..." : "Отправить отзыв"}
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && <Toast message={toast} onClose={() => setToast("")} />}
    </Layout>
  );
}

export default Profile;
