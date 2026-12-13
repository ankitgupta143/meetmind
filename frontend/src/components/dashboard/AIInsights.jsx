export default function AIInsights({ insights }) {
  if (!insights?.length) return null;
  return (
    <section className="dashboard-panel rounded-xl border p-5 sm:p-7">
      <h2 className="text-xl font-semibold">Meeting insights</h2>
      <dl className="mt-5 grid gap-6 sm:grid-cols-3">
        {insights.map(item => (
          <div key={item.id} className="min-w-0 border-t pt-4">
            <dt className="text-sm text-muted-foreground">{item.title}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums">{item.value}</dd>
            <dd className="mt-2 text-sm text-muted-foreground">{item.description}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
