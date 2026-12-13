export default function TopicsDiscussed({ analytics }) {
  const topics = [...(analytics?.topics ?? [])].sort((a, b) => b.percentage - a.percentage);
  return (
    <section>
      <h3>Discussion topics</h3>
      {!topics.length && <p>No topics identified.</p>}
      <dl>
        {topics.map(({ name, percentage }, index) => (
          <div key={index} className="report-pair">
            <dt>{name}</dt>
            <dd>{percentage == null ? "—" : percentage + "%"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
