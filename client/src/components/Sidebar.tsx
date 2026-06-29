import {
  BarChart3,
  Check,
  Home,
  LogOut,
  Palette,
  Shield,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api, { API_BASE_URL } from "../api/api";
import recoveryIcon from "../assets/photo_5330450513859911161_y.jpg";
import { redirectWithPageTransition } from "../utils/pageTransition";
import { clearSession, hasSession } from "../utils/session";
import LogoutModal from "./LogoutModal";
import "../styles/sidebar.css";

const navItems = [
  { to: "/dashboard", label: "Главная", icon: Home },
  { to: "/statistics", label: "Статистика", icon: BarChart3 },
  { to: "/profile", label: "Профиль", icon: User },
];

const themes = [
  { name: "green", label: "Зеленый", color: "#69e89c" },
  { name: "red", label: "Красный", color: "#ff6b6b" },
  { name: "orange", label: "Оранжевый", color: "#ff9f43" },
  { name: "yellow", label: "Желтый", color: "#f7d154" },
  { name: "blue", label: "Синий", color: "#5fa8ff" },
  { name: "indigo", label: "Индиго", color: "#8f8cff" },
  { name: "violet", label: "Фиолетовый", color: "#d777ff" },
];

function Sidebar() {
  const location = useLocation();
  const isAdmin = hasSession() && localStorage.getItem("isAdmin") === "true";
  const [showLogout, setShowLogout] = useState(false);
  const [showMobileThemes, setShowMobileThemes] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [theme, setTheme] = useState(localStorage.getItem("pageTheme") || "green");
  const mobileThemePickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("pageTheme", theme);
  }, [theme]);

  useEffect(() => {
    if (!showMobileThemes) return;

    const closeThemePicker = (event: PointerEvent) => {
      if (!mobileThemePickerRef.current?.contains(event.target as Node)) {
        setShowMobileThemes(false);
      }
    };

    document.addEventListener("pointerdown", closeThemePicker);
    return () => document.removeEventListener("pointerdown", closeThemePicker);
  }, [showMobileThemes]);

  useEffect(() => {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    api.get(`/profile/${userId}`, { timeout: 6000 })
      .then((response) => {
        const telegramId = response.data.telegram_id;
        setAvatarUrl(telegramId ? `${API_BASE_URL}/telegram/avatar/${telegramId}` : response.data.telegram_photo_url || "");
      })
      .catch(() => setAvatarUrl(""));
  }, []);

  const handleLogout = () => {
    clearSession();
    redirectWithPageTransition("/");
  };

  return (
    <>
      <div className="mobile-toolbar">
        <div className="mobile-brand">
          <Link className="mobile-avatar-link" to="/profile" aria-label="Открыть профиль">
            <img
              src={avatarUrl || recoveryIcon}
              alt=""
              onError={() => setAvatarUrl("")}
            />
          </Link>
          <span>Redb1ckTeam</span>
        </div>
        <div className="mobile-toolbar-actions">
          {isAdmin && (
            <Link to="/admin" aria-label="Открыть админ-панель">
              <Shield size={19} />
            </Link>
          )}
          <div className="mobile-theme-control" ref={mobileThemePickerRef}>
            <button
              type="button"
              className={showMobileThemes ? "mobile-theme-button active" : "mobile-theme-button"}
              onClick={() => setShowMobileThemes((open) => !open)}
              aria-label="Выбрать цвет темы"
              aria-expanded={showMobileThemes}
            >
              <Palette size={19} />
            </button>

            {showMobileThemes && (
              <div className="mobile-theme-popover">
                <div className="mobile-theme-popover-title">
                  <Palette size={16} />
                  <span>Цвет интерфейса</span>
                </div>
                <div className="mobile-theme-options">
                  {themes.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      className={theme === item.name ? "mobile-theme-option active" : "mobile-theme-option"}
                      onClick={() => {
                        setTheme(item.name);
                        setShowMobileThemes(false);
                      }}
                    >
                      <span className="mobile-theme-swatch" style={{ backgroundColor: item.color }} />
                      <span>{item.label}</span>
                      {theme === item.name && <Check size={15} />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button type="button" onClick={() => setShowLogout(true)} aria-label="Выйти">
            <LogOut size={19} />
          </button>
        </div>
      </div>

      <aside className="sidebar">
        <div className="sidebar-main">
          <div className="brand">
            <Link className="brand-mark" to="/profile" aria-label="Открыть профиль">
              <img
                src={avatarUrl || recoveryIcon}
                alt=""
                onError={() => setAvatarUrl("")}
              />
            </Link>
            <Link className="brand-copy" to="/dashboard" aria-label="На главную">
              <strong>Трекер зависимостей</strong>
              <small>Redb1ck Team</small>
            </Link>
          </div>

          <nav className="sidebar-nav" aria-label="Основная навигация">
            {navItems.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className={location.pathname === to ? "nav-item active" : "nav-item"}
              >
                <Icon size={19} strokeWidth={2} />
                <span>{label}</span>
              </Link>
            ))}

            {isAdmin && (
              <Link
                to="/admin"
                className={`nav-item admin-nav-item${location.pathname.startsWith("/admin") ? " active" : ""}`}
              >
                <Shield size={19} />
                <span>Админ</span>
              </Link>
            )}
          </nav>

          <div className="theme-picker" aria-label="Цвет страницы">
            <Palette size={16} />
            <div>
              {themes.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  className={theme === item.name ? "theme-dot active" : "theme-dot"}
                  style={{ backgroundColor: item.color }}
                  onClick={() => setTheme(item.name)}
                  title={item.label}
                  aria-label={item.label}
                />
              ))}
            </div>
          </div>
        </div>

        <button className="logout-btn" onClick={() => setShowLogout(true)} title="Выйти">
          <LogOut size={18} />
          <span>Выйти</span>
        </button>

      </aside>

      {showLogout && (
        <LogoutModal
          onClose={() => setShowLogout(false)}
          onConfirm={handleLogout}
        />
      )}
    </>
  );
}

export default Sidebar;
