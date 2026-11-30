import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "color-scheme";
const THEME_COLOR = { light: "#f4f1ea", dark: "#15130f" };

// The scheme most recently asked for. A View Transition applies it on the
// next rendered frame, so <html> can lag behind a quick second click.
let requestedScheme = null;

function applyScheme(scheme, { animate = false } = {}) {
  const root = document.documentElement;
  requestedScheme = scheme;
  // Applies the latest request, not this call's: if a quicker second click
  // came in while this switch waited for its frame, that click wins.
  const commit = () => {
    root.setAttribute("data-color-scheme", requestedScheme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[requestedScheme]);
  };
  if (root.getAttribute("data-color-scheme") === scheme) return;

  // Pause per-element colour transitions so the page changes as one piece,
  // then crossfade it once where View Transitions exist.
  root.classList.add("color-scheme-switching");
  const done = () => requestAnimationFrame(() => root.classList.remove("color-scheme-switching"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animate && !reduceMotion && document.startViewTransition) {
    document.startViewTransition(commit).finished.finally(done);
  } else {
    commit();
    done();
  }
}

/**
 * Light/dark switch in the header. Light is the default for every visitor,
 * whatever their system setting; index.html applies a stored "dark" choice
 * before first paint, and this button changes and stores it.
 *
 * The pressed state is only known in the browser, so it starts unset: the
 * pre-rendered HTML and the first client render match, and both icons are
 * drawn with CSS choosing which one shows.
 */
export default function ThemeToggle() {
  const [scheme, setScheme] = useState(null);

  useEffect(() => {
    setScheme(document.documentElement.getAttribute("data-color-scheme") === "dark" ? "dark" : "light");
  }, []);

  const isDark = scheme === "dark";
  const toggle = () => {
    // Not React state: a click can land before the effect above has run, or
    // while an earlier switch is still waiting for its transition frame.
    const current = requestedScheme ?? document.documentElement.getAttribute("data-color-scheme");
    const next = current === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode: the choice lasts for this page view only */
    }
    applyScheme(next, { animate: true });
    setScheme(next);
  };

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-label="Dark theme"
      aria-pressed={scheme ? isDark : undefined}
      title={scheme ? (isDark ? "Switch to light theme" : "Switch to dark theme") : undefined}
      onClick={toggle}
    >
      <Moon className="theme-toggle__icon theme-toggle__icon--moon" size={18} aria-hidden="true" />
      <Sun className="theme-toggle__icon theme-toggle__icon--sun" size={18} aria-hidden="true" />
    </button>
  );
}
