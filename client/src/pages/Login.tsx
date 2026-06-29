import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, ExternalLink, Send } from "lucide-react";
import { useNavigate } from "react-router-dom";
import recoveryIcon from "../assets/photo_5330450513859911161_y.jpg";
import api from "../api/api";
import { navigateWithPageTransition } from "../utils/pageTransition";
import { hasSession, saveSession as persistSession } from "../utils/session";
import "../styles/auth.css";

function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [telegramCode, setTelegramCode] = useState("");
  const [telegramOpen, setTelegramOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const pollingIntervalRef = useRef<number | null>(null);
  const pollingTimeoutRef = useRef<number | null>(null);
  const pollingRequestActiveRef = useRef(false);

  useEffect(() => {
    if (hasSession()) {
      navigateWithPageTransition(navigate, "/dashboard", { replace: true });
    }
  }, [navigate]);

  const stopTelegramPolling = useCallback(() => {
    if (pollingIntervalRef.current !== null) {
      window.clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    if (pollingTimeoutRef.current !== null) {
      window.clearTimeout(pollingTimeoutRef.current);
      pollingTimeoutRef.current = null;
    }

    pollingRequestActiveRef.current = false;
  }, []);

  useEffect(() => stopTelegramPolling, [stopTelegramPolling]);

  const getLoginError = (error: unknown) => {
    const responseError = error as { response?: { data?: { error?: string; block_reason?: string } } };
    return responseError.response?.data?.block_reason || responseError.response?.data?.error || "";
  };

  const saveSession = (data: { token: string; isAdmin?: boolean; user: { id: number } }) => {
    persistSession(data);
    navigateWithPageTransition(navigate, "/dashboard");
  };

  const copyCode = async () => {
    if (!telegramCode) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(telegramCode);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = telegramCode;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        textarea.style.pointerEvents = "none";
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);

        const copied = document.execCommand("copy");
        document.body.removeChild(textarea);

        if (!copied) {
          throw new Error("Copy command failed");
        }
      }

      setCopyStatus("Код скопирован");
    } catch {
      setCopyStatus("Выдели код и скопируй вручную");
    }
  };

  const handleTelegram = async () => {
    stopTelegramPolling();
    setError("");
    setCopyStatus("");
    setLoading(true);

    try {
      const response = await api.get("/telegram/code");
      const code = response.data.code;
      setTelegramCode(code);
      setTelegramOpen(true);
      setLoading(false);

      pollingIntervalRef.current = window.setInterval(async () => {
        if (pollingRequestActiveRef.current) return;
        pollingRequestActiveRef.current = true;

        try {
          const check = await api.get(`/telegram/check/${code}`);
          if (check.data.verified) {
            stopTelegramPolling();
            setLoading(true);
            const login = await api.post("/telegram/login", { code });
            saveSession(login.data);
          }
        } catch (error) {
          stopTelegramPolling();
          setError(getLoginError(error) || "Не удалось проверить код. Попробуй получить новый.");
          setLoading(false);
        } finally {
          pollingRequestActiveRef.current = false;
        }
      }, 2000);

      pollingTimeoutRef.current = window.setTimeout(stopTelegramPolling, 10 * 60 * 1000);
    } catch (error) {
      const responseError = error as { response?: unknown };
      const message = getLoginError(error);

      setError(
        message || (responseError.response
          ? "Не удалось получить код. Попробуй ещё раз."
          : "Не удалось подключиться к серверу. Проверь, что сервер запущен, и повтори попытку.")
      );
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      {loading && (
        <div className="auth-loading-overlay">
          <div className="auth-loader" />
          <p>Проверяем подтверждение...</p>
        </div>
      )}

      <button className="auth-back-btn" onClick={() => navigateWithPageTransition(navigate, "/")}>
        <ArrowLeft size={17} />
        На главную
      </button>

      <section className="auth-shell">
        <div className="auth-cover">
          <img src={recoveryIcon} alt="Символ контроля зависимостей" />
          <div className="auth-cover-shade" />
          <div className="auth-cover-copy">
            <span>Redb1ck Team</span>
            <strong>Трекер<br />зависимостей</strong>
            <p>Контролируй привычки. Сохраняй серии. Продолжай двигаться.</p>
          </div>
        </div>

        <div className="auth-panel">
          <div className="auth-brand-mobile">
            <img src={recoveryIcon} alt="" />
            <span>Трекер зависимостей</span>
          </div>

          {!telegramOpen ? (
            <>
              <span className="auth-kicker">Вход и регистрация</span>
              <h1 className="auth-title">Продолжить через Telegram</h1>
              <p className="auth-subtitle">
                Нажми кнопку, получи код и отправь его нашему Telegram-боту.
                После подтверждения вход выполнится автоматически, а для нового пользователя создастся аккаунт.
              </p>

              {error && <div className="auth-error">{error}</div>}

              <button type="button" className="telegram-btn" onClick={handleTelegram} disabled={loading}>
                <Send size={19} />
                Получить код для входа
              </button>

              <div className="auth-steps">
                <span><b>1</b> Получи код</span>
                <span><b>2</b> Отправь его боту</span>
                <span><b>3</b> Вернись в приложение</span>
              </div>
            </>
          ) : (
            <>
              <span className="auth-kicker">Подтверждение Telegram</span>
              <h1 className="auth-title">Отправь этот код боту</h1>
              <p className="auth-subtitle">
                Скопируй код, открой бота и отправь его одним сообщением.
                Эта страница сама заметит подтверждение.
              </p>

              {error && <div className="auth-error">{error}</div>}

              <div className="telegram-code">{telegramCode}</div>
              <button type="button" className="copy-code-btn" onClick={copyCode}>
                {copyStatus === "Код скопирован" ? <Check size={18} /> : <Copy size={18} />}
                {copyStatus || "Скопировать код"}
              </button>
              <a className="open-telegram-btn" href="https://t.me/addiction_tracker_auth_bot" target="_blank" rel="noreferrer">
                Открыть Telegram-бота
                <ExternalLink size={17} />
              </a>
              <button className="get-new-code" type="button" onClick={handleTelegram}>Получить новый код</button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

export default Login;
