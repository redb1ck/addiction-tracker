import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { API_BASE_URL } from "../api/api";

const HEARTBEAT_INTERVAL = 20_000;

function UserPresence() {
  const location = useLocation();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const sendPresence = (endpoint: "heartbeat" | "offline", keepalive = false) => {
      fetch(`${API_BASE_URL}/presence/${endpoint}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        keepalive,
      }).catch(() => undefined);
    };

    const handleVisibilityChange = () => {
      sendPresence(document.visibilityState === "visible" ? "heartbeat" : "offline", true);
    };

    const handlePageHide = () => sendPresence("offline", true);

    sendPresence("heartbeat");
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        sendPresence("heartbeat");
      }
    }, HEARTBEAT_INTERVAL);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [location.pathname]);

  return null;
}

export default UserPresence;
