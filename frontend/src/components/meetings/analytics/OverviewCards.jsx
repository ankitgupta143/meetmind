export function talkTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  const s = Math.round(seconds);
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor(s / 60) % 60;
  return [hours && hours + "h", minutes && minutes + "m", (s % 60 || !s) && s % 60 + "s"]
    .filter(Boolean).join(" ");
}

export default function OverviewCards({ analytics }) {
  const items = [
    ["Speaking time", talkTime(analytics?.totalTalkTimeSeconds)],
    ["Speakers", analytics?.speakerStats?.length],
    ["Segments", analytics?.messageCount],
    ["Words", analytics?.wordCount],
  ];
  return (
    <dl className="report-stats">
      {items.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value?.toLocaleString() ?? "—"}</dd></div>
      ))}
    </dl>
  );
}
