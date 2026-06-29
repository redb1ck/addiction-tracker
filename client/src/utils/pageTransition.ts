import type { NavigateFunction, To } from "react-router-dom";

const TRANSITION_MS = 180;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const navigateWithPageTransition = (
  navigate: NavigateFunction,
  to: To,
  options?: { replace?: boolean }
) => {
  if (prefersReducedMotion()) {
    navigate(to, options);
    return;
  }

  document.body.classList.add("app-is-leaving");

  window.setTimeout(() => {
    navigate(to, options);
    document.body.classList.remove("app-is-leaving");
  }, TRANSITION_MS);
};

export const redirectWithPageTransition = (to: string) => {
  if (prefersReducedMotion()) {
    window.location.href = to;
    return;
  }

  document.body.classList.add("app-is-leaving");

  window.setTimeout(() => {
    window.location.href = to;
  }, TRANSITION_MS);
};
