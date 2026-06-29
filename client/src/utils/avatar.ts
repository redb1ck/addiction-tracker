import { API_BASE_URL } from "../api/api";

export const USER_AVATAR_EVENT = "tracker:user-avatar-updated";
const USER_AVATAR_STORAGE_KEY = "userAvatarUrl";

type AvatarProfile = {
  telegram_id?: string | number | null;
  telegram_photo_url?: string | null;
};

export const getTelegramAvatarUrl = (profile: AvatarProfile) => {
  if (profile.telegram_id) {
    return `${API_BASE_URL}/telegram/avatar/${profile.telegram_id}`;
  }

  return profile.telegram_photo_url || "";
};

export const getCachedAvatarUrl = () => localStorage.getItem(USER_AVATAR_STORAGE_KEY) || "";

export const cacheAvatarUrl = (url: string) => {
  if (url) {
    localStorage.setItem(USER_AVATAR_STORAGE_KEY, url);
  } else {
    localStorage.removeItem(USER_AVATAR_STORAGE_KEY);
  }

  window.dispatchEvent(new CustomEvent(USER_AVATAR_EVENT, { detail: { url } }));
};

export const clearCachedAvatarUrl = () => {
  localStorage.removeItem(USER_AVATAR_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent(USER_AVATAR_EVENT, { detail: { url: "" } }));
};
