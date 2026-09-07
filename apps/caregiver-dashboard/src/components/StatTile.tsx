export function StatTile({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "default" | "danger";
}) {
  const border =
    tone === "danger" ? "border-gamosa-red/35 bg-gamosa-red/5" : "border-sand bg-white";
  const valueColor = tone === "danger" ? "text-gamosa-red" : "text-deep-hill";
  return (
    <article className={`rounded-2xl border p-5 shadow-xs transition-shadow duration-200 hover:shadow-sm ${border}`}>
      <p className="text-xs font-semibold uppercase tracking-wider text-mist-blue">{label}</p>
      <p className={`mt-2 font-serif text-2xl font-medium sm:text-3xl ${valueColor}`}>{value}</p>
      <p className="mt-1 text-xs text-mist-blue/90">{hint}</p>
    </article>
  );
}
