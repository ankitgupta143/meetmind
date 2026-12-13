function timestamp(seconds) {
  const time = Math.max(0, Math.floor(seconds || 0));
  return [Math.floor(time / 60), time % 60].map(n => String(n).padStart(2, "0")).join(":");
}

export default function MeetingTimeline({ insights }) {
  const events = [...(insights?.timeline ?? [])].sort((a, b) => a.timestamp - b.timestamp);
  return (
    <section>
      <h3>Meeting timeline</h3>
      {!events.length && <p>No timeline entries for this recording.</p>}
      <ol>
        {events.map((event, index) => (
          <li key={index}>
            <time>{timestamp(event.timestamp)}</time>
            <div>
              <h4>{event.title}</h4>
              {event.description && <p>{event.description}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
