"use client";

import { useEffect, useState } from "react";
import { Icon } from "./icons";

export function ThemeToggle({ labelLight, labelDark }: { labelLight: string; labelDark: string }) {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    setReady(true);
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("sanad-theme", next ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn-ghost btn-sm border border-transparent hover:border-border"
      aria-label={dark ? labelLight : labelDark}
      title={dark ? labelLight : labelDark}
    >
      <Icon name={ready && dark ? "sun" : "moon"} size={17} />
    </button>
  );
}
