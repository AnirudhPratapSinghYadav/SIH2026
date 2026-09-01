import { useCaregiverLiveRefresh } from "../hooks/useCaregiverLiveRefresh";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";

export function Sessions() {
  const { analytics: bundle, loading } = useCaregiverLiveRefresh();

  if (loading || !bundle) {
    return <p className="text-mist-blue">Loading sessions…</p>;
  }

  return (
    <>
      <PageHeader title="Session history" hint="Recent play, without score headlines." />
      <p className="mb-4 text-sm text-mist-blue">{bundle.updatedLabel}</p>
      {bundle.source === "demo" ? (
        <div className="mb-5">
          <Notice>
            Session list is demo data. Sign in with the API to see live elderly play history.
          </Notice>
        </div>
      ) : null}
      {bundle.sessions.length === 0 ? (
        <p className="text-mist-blue">No game sessions recorded yet. Play a game on the elderly app.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-separate border-spacing-y-2 text-left">
            <thead>
              <tr className="text-sm text-mist-blue">
                <th className="px-3">Game</th>
                <th className="px-3">When</th>
                <th className="px-3">Vs usual</th>
                <th className="px-3">Finished</th>
              </tr>
            </thead>
            <tbody>
              {bundle.sessions.map((row) => (
                <tr key={row.id} className="bg-white">
                  <td className="rounded-l-xl px-3 py-3">{row.game}</td>
                  <td className="px-3 py-3">{row.playedAt}</td>
                  <td className="px-3 py-3">{row.accuracy}% this play</td>
                  <td className="rounded-r-xl px-3 py-3">
                    {row.completed ? "Yes" : "Stopped early"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
