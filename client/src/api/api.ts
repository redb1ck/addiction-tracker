import axios from "axios";
import { restoreSession } from "../utils/session";

const developmentApiUrl = `http://${window.location.hostname}:5000`;

export const API_BASE_URL = String(
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? developmentApiUrl : "")
).replace(/\/$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use(
  (config) => {
    restoreSession();

    const token =
      localStorage.getItem(
        "token"
      );

    if (token) {

      config.headers.Authorization =
        `Bearer ${token}`;
    }

    return config;
  }
);

export default api;
