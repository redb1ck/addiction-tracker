import React from "react";

import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import Welcome from "./pages/Welcome";
import Login from "./pages/Login";
import Register from "./pages/Register";

import Dashboard from "./pages/Dashboard";
import Habits from "./pages/Habits";
import History from "./pages/History";
import Statistics from "./pages/Statistics";

import Profile from "./pages/Profile";
import Admin from "./pages/Admin";
import UserDetails from "./pages/UserDetails";
import UserPresence from "./components/UserPresence";
import { hasSession } from "./utils/session";

function PrivateRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  return hasSession()
    ? children
    : <Navigate to="/login" />;
}

function AdminRoute({
  children,
}: {
  children: React.ReactNode;
}) {

  const isAdmin =
    hasSession() && localStorage.getItem("isAdmin") === "true";

  if (!isAdmin) {
    return (
      <Navigate
        to="/dashboard"
      />
    );
  }

  return children;
}

function AnimatedRoutes() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleInternalLink = (event: React.MouseEvent<HTMLDivElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const anchor = (event.target as HTMLElement).closest("a");
    if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) {
      return;
    }

    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) {
      return;
    }

    const destination = `${url.pathname}${url.search}${url.hash}`;
    const current = `${location.pathname}${location.search}${location.hash}`;
    if (destination === current) {
      return;
    }

    event.preventDefault();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      navigate(destination);
      return;
    }

    document.body.classList.add("app-is-leaving");
    window.setTimeout(() => {
      navigate(destination);
      document.body.classList.remove("app-is-leaving");
    }, 180);
  };

  return (
    <div className="route-stage" key={location.pathname} onClickCapture={handleInternalLink}>
      <Routes location={location}>

          <Route
            path="/"
            element={<Welcome />}
          />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <Dashboard />
            </PrivateRoute>
          }
        />

        <Route
          path="/habits"
          element={
            <PrivateRoute>
              <Habits />
            </PrivateRoute>
          }
        />

        <Route
          path="/history"
          element={
            <PrivateRoute>
              <History />
            </PrivateRoute>
          }
        />

        <Route
          path="/statistics"
          element={
            <PrivateRoute>
              <Statistics />
            </PrivateRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <PrivateRoute>
              <Profile />
            </PrivateRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <AdminRoute>
              <Admin />
            </AdminRoute>
          }
        />

        <Route
          path="/admin/user/:id"
          element={
            <AdminRoute>
              <UserDetails />
            </AdminRoute>
          }
        />

        <Route
          path="*"
          element={
            <Navigate to="/" />
          }
        />

        </Routes>
    </div>
  );
}

function App() {

  return (

    <BrowserRouter>

      <UserPresence />
      <AnimatedRoutes />

    </BrowserRouter>

  );
}

export default App;
