import { useEffect, useState } from "react";

export function clockAngles(now: Date) {
  const minutes = now.getMinutes();
  const hours = now.getHours() % 12;
  return {
    hour: hours * 30 + minutes * 0.5,
    minute: minutes * 6,
  };
}

/** Live clock that re-renders on the minute boundary (plus a first tick right away). */
export function useNow(language: string) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let interval: number | null = null;
    const msToNextMinute = 60_000 - (Date.now() % 60_000) + 50;
    const align = window.setTimeout(() => {
      setNow(new Date());
      interval = window.setInterval(() => setNow(new Date()), 60_000);
    }, msToNextMinute);
    return () => {
      window.clearTimeout(align);
      if (interval !== null) {
        window.clearInterval(interval);
      }
    };
  }, [language]);

  const locale = language === "as" ? "as-IN" : "en-IN";
  return {
    now,
    day: now.toLocaleDateString(locale, { weekday: "long" }),
    date: now.toLocaleDateString(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    time: now.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" }),
  };
}
