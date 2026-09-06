type SessionRow = { playedAt: string; completedOrQuit: string };

function sameLocalDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** True when at least one *completed* session was played today (local time). Quits do not count. */
export function playedToday(rows: SessionRow[], now: Date = new Date()): boolean {
  return rows.some((row) => {
    if (row.completedOrQuit === "quit") {
      return false;
    }
    const at = new Date(row.playedAt);
    return !Number.isNaN(at.getTime()) && sameLocalDay(at, now);
  });
}
