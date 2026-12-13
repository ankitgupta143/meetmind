export default function AIBreakdown({ insights }) {
  if (!insights) return null;
  const metrics = [
    ["Action items", insights.actionItems?.length],
    ["Decisions", insights.decisions?.length],
    ["Risks", insights.risks?.length],
    ["Timeline entries", insights.timeline?.length],
    ["Provider", insights.provider],
    ["Model", insights.model],
    ["Status", insights.status],
    ["Generated", insights.generatedAt && new Date(insights.generatedAt).toLocaleString()],
  ].filter(([, value]) => value != null && value !== "");
  if (!metrics.length) return null;
  return (
    <section>
      <h3>Report details</h3>
      <dl className="report-details">
        {metrics.map(([label, value]) => (
          <div className="report-pair" key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
    </section>
  );
}
