"use client";

import { useEffect, useState, type ReactNode } from "react";
import { RtIconByName } from "@/components/repair-projects/RepairProjectIcons";

const STORAGE_KEY = "remcard-theme";

type Props = {
  children: ReactNode;
  foot: ReactNode;
};

export function RepairProjectPublicChrome({ children, foot }: Props) {
  const [dark, setDark] = useState(false);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "dark" || stored === "light") {
      setManual(true);
      setDark(stored === "dark");
      document.documentElement.setAttribute("data-theme", stored);
      return;
    }
    const pref = window.matchMedia("(prefers-color-scheme: dark)");
    setDark(pref.matches);
    document.documentElement.setAttribute("data-theme", pref.matches ? "dark" : "light");
    const onChange = (e: MediaQueryListEvent) => {
      if (!manual) {
        setDark(e.matches);
        document.documentElement.setAttribute("data-theme", e.matches ? "dark" : "light");
      }
    };
    pref.addEventListener("change", onChange);
    return () => pref.removeEventListener("change", onChange);
  }, [manual]);

  const toggleTheme = () => {
    setManual(true);
    setDark((prev) => {
      const next = !prev;
      const theme = next ? "dark" : "light";
      localStorage.setItem(STORAGE_KEY, theme);
      document.documentElement.setAttribute("data-theme", theme);
      return next;
    });
  };

  return (
    <div className="rt-worker-public rt-scope" data-testid="pj-public">
      <header className="rt-public-top">
        <a
          className="rt-public-brand wordmark"
          href="https://remcard.ru"
          rel="noopener noreferrer"
          aria-label="RemCard"
        >
          <span className="mark" aria-hidden>
            <RtIconByName name="home" />
          </span>
          <span>
            <strong>
              remcard<span>.</span>
            </strong>
            <small>для партнёров</small>
          </span>
        </a>
        <button
          type="button"
          className="rt-theme-btn"
          aria-label={dark ? "Включить светлую тему" : "Включить тёмную тему"}
          aria-pressed={dark}
          data-testid="button-theme"
          onClick={toggleTheme}
        >
          <RtIconByName name="moon" className="moon" />
          <RtIconByName name="sun" className="sun" />
        </button>
      </header>
      {children}
      <footer className="rt-public-foot">{foot}</footer>
    </div>
  );
}