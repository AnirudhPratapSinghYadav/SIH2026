import React, { useState } from "react";

import { useCaregiverLiveRefresh } from "../hooks/useCaregiverLiveRefresh";
import { TrendChart } from "../components/charts/TrendChart";
import { LiveSyncBadge } from "../components/LiveSyncBadge";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";
import { Skeleton } from "../components/Skeleton";

export function Progress() {
  const { analytics: bundle, loading, isLive, lastSync, refresh } = useCaregiverLiveRefresh();
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  if (loading || !bundle) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  function toggleSession(id: string) {
    setExpandedSessionId((prev) => (prev === id ? null : id));
  }

  const completionRate =
    bundle.sessionsCount > 0
      ? Math.round((bundle.finishedCount / bundle.sessionsCount) * 100)
      : 0;

  return (
    <>
      <PageHeader
        title="Weekly Progress"
        hint="Performance compared to their personal baseline. Nothing here is a diagnosis."
      />

      <LiveSyncBadge isLive={isLive} lastSync={lastSync} onRefresh={() => void refresh()} />
      <p className="mb-4 text-sm text-mist-blue">{bundle.updatedLabel}</p>

      {bundle.source === "demo" ? (
        <div className="mb-5">
          <Notice>
            Charts and sessions below are labeled demo or last-cached data, not live truth.
          </Notice>
        </div>
      ) : null}

      <section className="mb-8 rounded-xl border border-mist-blue/10 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-semibold text-deep-hill">What changed this week?</h2>
        <ul className="list-disc space-y-1 pl-5 text-deep-hill">
          <li>
            {bundle.sessionsCount} session{bundle.sessionsCount !== 1 ? "s" : ""}{" "}
            {bundle.sessionsCount === 1 ? "was" : "were"} opened.
          </li>
          <li>
            {bundle.finishedCount} session{bundle.finishedCount !== 1 ? "s" : ""}{" "}
            {bundle.finishedCount === 1 ? "was" : "were"} completed ({completionRate}% finish rate).
          </li>
          {bundle.periodAccuracy !== null ? (
            <li>
              Average accuracy this week: {Math.round(bundle.periodAccuracy)}% (baseline{" "}
              {Math.round(bundle.patient.baselineAccuracy)}%).
            </li>
          ) : null}
          {bundle.note ? <li>{bundle.note}</li> : null}
        </ul>
      </section>

      <div className="mb-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-mist-blue/10 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold text-deep-hill">Accuracy</h2>
          <TrendChart
            data={bundle.trends}
            dataKey="accuracy"
            baseline={bundle.patient.baselineAccuracy}
          />
        </section>

        <section className="rounded-xl border border-mist-blue/10 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-semibold text-deep-hill">Reaction time</h2>
          <TrendChart
            data={bundle.trends}
            dataKey="reactionMs"
            baseline={bundle.patient.baselineReactionMs}
          />
        </section>
      </div>

      <section className="rounded-xl border border-mist-blue/10 bg-white p-5 shadow-sm">
        <h2 className="mb-4 font-semibold text-deep-hill">Session History</h2>
        {bundle.sessions.length === 0 ? (
          <p className="text-mist-blue">No game sessions recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-mist-blue/20 text-mist-blue">
                  <th className="w-8 pb-3 pr-4 font-medium" />
                  <th className="pb-3 pr-4 font-medium">Game</th>
                  <th className="pb-3 pr-4 font-medium">When</th>
                  <th className="pb-3 pr-4 font-medium">Accuracy</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist-blue/10">
                {bundle.sessions.map((row) => (
                  <React.Fragment key={row.id}>
                    <tr
                      className="group cursor-pointer transition-colors hover:bg-mist-blue/5"
                      onClick={() => toggleSession(row.id)}
                    >
                      <td className="py-3 pr-2 text-mist-blue">
                        <span
                          className={`inline-block transform transition-transform ${
                            expandedSessionId === row.id ? "rotate-90" : ""
                          }`}
                        >
                          ▶
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-medium text-deep-hill">{row.game}</td>
                      <td className="py-3 pr-4 text-mist-blue">{row.playedAt}</td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center rounded-full bg-mist-blue/10 px-2.5 py-0.5 font-medium text-deep-hill">
                          {row.accuracy}%
                        </span>
                      </td>
                      <td className="py-3">
                        {row.completed ? (
                          <span className="font-medium text-tea-garden">Completed</span>
                        ) : (
                          <span className="text-yellow-600">Stopped early</span>
                        )}
                      </td>
                    </tr>
                    {expandedSessionId === row.id ? (
                      <tr className="bg-mist-blue/5">
                        <td colSpan={5} className="border-b border-mist-blue/10 px-6 py-4">
                          <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
                            <div>
                              <p className="mb-1 text-mist-blue">Duration</p>
                              <p className="font-medium text-deep-hill">
                                {row.sessionDurationSec
                                  ? `${Math.floor(row.sessionDurationSec / 60)}m ${row.sessionDurationSec % 60}s`
                                  : "Unknown"}
                              </p>
                            </div>
                            <div>
                              <p className="mb-1 text-mist-blue">Reaction Time</p>
                              <p className="font-medium text-deep-hill">{row.reactionMs} ms</p>
                            </div>
                            <div>
                              <p className="mb-1 text-mist-blue">Hints Used</p>
                              <p className="font-medium text-deep-hill">{row.hintsUsed ?? 0}</p>
                            </div>
                            <div>
                              <p className="mb-1 text-mist-blue">Errors Made</p>
                              <p className="font-medium text-deep-hill">{row.errors ?? 0}</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
