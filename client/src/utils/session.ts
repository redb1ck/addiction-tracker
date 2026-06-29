const SESSION_COOKIE_DAYS = 180;

type SessionData = {
  token: string;
  userId: string;
  isAdmin: string;
};

const cookieOptions = () => {
  const maxAge = SESSION_COOKIE_DAYS * 24 * 60 * 60;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  return `; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
};

const setCookie = (name: string, value: string) => {
  document.cookie = `${name}=${encodeURIComponent(value)}${cookieOptions()}`;
};

const getCookie = (name: string) => {
  const item = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));

  return item ? decodeURIComponent(item.split("=").slice(1).join("=")) : "";
};

const deleteCookie = (name: string) => {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
};

export const saveSession = (data: { token: string; isAdmin?: boolean; user: { id: number } }) => {
  const session: SessionData = {
    token: data.token,
    userId: String(data.user.id),
    isAdmin: data.isAdmin ? "true" : "false",
  };

  localStorage.setItem("token", session.token);
  localStorage.setItem("userId", session.userId);
  localStorage.setItem("isAdmin", session.isAdmin);

  setCookie("tracker_token", session.token);
  setCookie("tracker_user_id", session.userId);
  setCookie("tracker_is_admin", session.isAdmin);
};

export const restoreSession = () => {
  const token = localStorage.getItem("token") || getCookie("tracker_token");
  const userId = localStorage.getItem("userId") || getCookie("tracker_user_id");
  const isAdmin = localStorage.getItem("isAdmin") || getCookie("tracker_is_admin") || "false";

  if (!token || !userId) return false;

  localStorage.setItem("token", token);
  localStorage.setItem("userId", userId);
  localStorage.setItem("isAdmin", isAdmin);

  setCookie("tracker_token", token);
  setCookie("tracker_user_id", userId);
  setCookie("tracker_is_admin", isAdmin);

  return true;
};

export const clearSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("userId");
  localStorage.removeItem("isAdmin");

  deleteCookie("tracker_token");
  deleteCookie("tracker_user_id");
  deleteCookie("tracker_is_admin");
};

export const hasSession = () => restoreSession();
