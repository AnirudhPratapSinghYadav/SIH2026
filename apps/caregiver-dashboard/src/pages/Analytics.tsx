import { useCaregiverLiveRefresh } from "../hooks/useCaregiverLiveRefresh";
import { TrendChart } from "../components/charts/TrendChart";
import { Notice } from "../components/Notice";
import { PageHeader } from "../components/PageHeader";

export function Analytics() {
  const { analytics: bundle, loading } = useCaregiverLiveRefresh();

  if (loading || !bundle) {
    return <p className="text-mist-blue">Loading analytics…</p>;
  }

  return (
    <>
      <PageHeader
        title="This week beside their usual"
        hint="Dashed line is their personal baseline. Nothing here is a diagnosis."
      />
      <p className="mb-4 text-sm text-mist-blue">{bundle.updatedLabel}</p>
      {bundle.source === "demo" ? (
        <div className="mb-5">
          <Notice>Charts below are demo data, not live truth.</Notice>
        </div>
      ) : null}
      {bundle.trends.length === 0 ? (
        <p className="text-mist-blue">No trend data yet. Sessions will appear after the first games.</p>
      ) : (
        <>
          <section className="mb-8 rounded-xl bg-white p-5">
            <h2 className="mb-3 font-semibold">Accuracy</h2>
            <TrendChart
              data={bundle.trends}
              dataKey="accuracy"
              baseline={bundle.patient.baselineAccuracy}
            />
          </section>
          <section className="rounded-xl bg-white p-5">
            <h2 className="mb-3 font-semibold">Reaction time</h2>
            <TrendChart
              data={bundle.trends}
              dataKey="reactionMs"
              baseline={bundle.patient.baselineReactionMs}
            />
            {bundle.note ? <p className="mt-3 text-sm text-mist-blue">{bundle.note}</p> : null}
          </section>
        </>
      )}
    </>
  );
}
