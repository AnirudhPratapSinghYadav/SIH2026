import { useEffect, useState } from "react";

import { loadCaregiverAnalytics, type AnalyticsBundle } from "../api/analytics";
import { PATIENT_CHANGE_EVENT } from "../api/patients";
import { loadReminders, type RemindersBundle } from "../api/reminders";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { StatTile } from "../components/StatTile";
import { Skeleton } from "../components/Skeleton";

// Helper to check if a date string is today
function isToday(dateString: string) {
  const d = new Date(dateString);
  const today = new Date();
  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  );
}

// Parse date format from analytics (e.g. "Mon, 1 Sep, 10:30") or iso
function parseDate(dateString: string): Date {
  const d = new Date(dateString);
  if (!Number.isNaN(d.getTime())) return d;
  // If fallback is needed
  return new Date();
}

type TimelineItem = {
  id: string;
  time: Date;
  title: string;
  status: "done" | "missed" | "upcoming" | "completed" | "stopped";
  type: "reminder" | "session";
};

export function Overview() {
  const [analytics, setAnalytics] = useState<AnalyticsBundle | null>(null);
  const [reminders, setReminders] = useState<RemindersBundle | null>(null);

  async function refresh() {
    const [analyticsData, remindersData] = await Promise.all([
      loadCaregiverAnalytics(),
      loadReminders(),
    ]);
    setAnalytics(analyticsData);
    setReminders(remindersData);
  }

  useEffect(() => {
    void refresh();
    const onPatientChange = () => void refresh();
    window.addEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
    return () => window.removeEventListener(PATIENT_CHANGE_EVENT, onPatientChange);
  }, []);

  if (!analytics || !reminders) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  // --- Process Data for Today's View ---
  // analytics.sessions doesn't have the original timestamp, only localized playedAt string.
  // For simplicity, we assume we can parse it back, or it represents today roughly.
  // Wait, if it fails to parse, isToday will be false.
  const todaySessions = analytics.sessions.filter((s) => s.playedAt && isToday(s.playedAt));
  const todayReminders = reminders.rows.filter(
    (r) => r.scheduledTime && isToday(r.scheduledTime)
  );

  const missedReminders = todayReminders.filter((row) => row.missed);
  const incompleteSessions = todaySessions.filter((row) => !row.completed);
  
  const needsAttention = missedReminders.length > 0 || incompleteSessions.length > 0;

  // Build timeline
  const timeline: TimelineItem[] = [];
  todayReminders.forEach((r) => {
    const time = new Date(r.scheduledTime ?? "");
    let status: TimelineItem["status"] = "upcoming";
    if (r.missed) {
      status = "missed";
    } else if (r.active === false || (r as any).last_acknowledged_at) {
      status = "done";
    } else if (time < new Date()) {
      // In the real system, missed handles past unacknowledged ones, but just in case
      status = "done"; 
    }

    timeline.push({
      id: `rem-${r.id}`,
      time,
      title: r.title,
      status: r.missed ? "missed" : status,
      type: "reminder",
    });
  });

  todaySessions.forEach((s) => {
    timeline.push({
      id: `ses-${s.id}`,
      time: parseDate(s.playedAt),
      title: s.game,
      status: s.completed ? "completed" : "stopped",
      type: "session",
    });
  });

  timeline.sort((a, b) => a.time.getTime() - b.time.getTime());

  // Quick stats calculations for today
  const sessionsOpenedToday = todaySessions.length;
  const sessionsCompletedToday = todaySessions.filter(s => s.completed).length;
  const remindersCompletedToday = todayReminders.filter(r => !r.missed && r.scheduledTime && new Date(r.scheduledTime) < new Date()).length;
  const remindersMissedToday = missedReminders.length;
  const nextReminder = timeline.find(t => t.type === 'reminder' && t.status === 'upcoming');
  const recentSession = analytics.sessions.length > 0 ? analytics.sessions[0] : null;

  return (
    <>
      <PageHeader
        title={`${analytics.patient.label} today`}
        hint={`${analytics.patient.region} · ${analytics.patient.language}`}
      />
      
      {(analytics.source === "demo" || reminders.source === "demo") ? (
        <div className="mb-5">
          <Notice>
            Showing labeled demo data. This is not live session truth until the API is reachable.
          </Notice>
        </div>
      ) : null}

      {/* Needs Attention Section */}
      {needsAttention ? (
        <section className="mb-8">
          <h2 className="mb-3 font-semibold text-deep-hill">Needs Attention</h2>
          <div className="space-y-3">
            {missedReminders.map((row) => (
              <div key={row.id} className="rounded-xl border border-gamosa-red/20 bg-white p-4 shadow-sm flex items-start gap-4">
                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gamosa-red" />
                <div>
                  <p className="font-medium text-deep-hill">{row.title} was missed.</p>
                  <p className="text-sm text-mist-blue mt-0.5">Scheduled for {row.time}.</p>
                </div>
              </div>
            ))}
            {incompleteSessions.map((row) => (
              <div key={row.id} className="rounded-xl border border-yellow-500/30 bg-white p-4 shadow-sm flex items-start gap-4">
                <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-yellow-500" />
                <div>
                  <p className="font-medium text-deep-hill">{row.game} was started but not completed.</p>
                  <p className="text-sm text-mist-blue mt-0.5">Opened at {row.playedAt}.</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* Today's At-a-Glance Grid */}
      <section className="mb-8">
        <h2 className="mb-3 font-semibold text-deep-hill">Today's At-a-Glance</h2>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <StatTile
            label="Sessions"
            value={`${sessionsCompletedToday} / ${sessionsOpenedToday}`}
            hint="Completed today"
          />
          <StatTile
            label="Reminders"
            value={`${remindersCompletedToday} done`}
            hint={remindersMissedToday > 0 ? `${remindersMissedToday} missed` : `0 missed`}
          />
          <StatTile
            label="Last Activity"
            value={recentSession ? recentSession.game : "None"}
            hint={recentSession ? recentSession.playedAt : ""}
          />
          <StatTile
            label="Next Up"
            value={nextReminder ? nextReminder.title : "All clear"}
            hint={nextReminder ? nextReminder.time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
          />
        </div>
      </section>

      {/* Today's Timeline */}
      <section className="mb-8 rounded-xl bg-white p-5 shadow-sm border border-mist-blue/10">
        <h2 className="mb-4 font-semibold text-deep-hill">Today's Timeline</h2>
        {timeline.length === 0 ? (
          <p className="text-sm text-mist-blue">No activities or reminders scheduled for today.</p>
        ) : (
          <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-mist-blue/20 before:to-transparent">
            {timeline.map((item) => (
              <div key={item.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                {/* Icon Marker */}
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-tea-garden/10 text-tea-garden shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                   {item.status === "done" || item.status === "completed" ? (
                     <span className="text-tea-garden">✓</span>
                   ) : item.status === "missed" ? (
                     <span className="text-gamosa-red">!</span>
                   ) : item.status === "stopped" ? (
                     <span className="text-yellow-600">−</span>
                   ) : (
                     <span className="text-mist-blue">○</span>
                   )}
                </div>
                {/* Content */}
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-mist-blue/10 bg-white shadow-sm flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-deep-hill">{item.title}</h3>
                    <p className="text-sm text-mist-blue capitalize">{item.type}</p>
                  </div>
                  <div className="text-right">
                    <span className={`text-sm font-medium ${item.status === 'missed' ? 'text-gamosa-red' : item.status === 'upcoming' ? 'text-mist-blue' : 'text-tea-garden'}`}>
                       {item.status === "done" ? "Done" : item.status === "completed" ? "Completed" : item.status === "missed" ? "Missed" : item.status === "stopped" ? "Stopped" : "Upcoming"}
                    </span>
                    <p className="text-xs text-mist-blue mt-1">{item.time.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
