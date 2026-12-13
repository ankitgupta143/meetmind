export default function SentimentTrend({ analytics }) {
  const { overall, score } = analytics?.sentiment ?? {};
  const available = Number.isFinite(score) && (analytics?.wordCount || analytics?.messageCount || score !== 0);
  return (
    <section>
      <h3>Estimated tone</h3>
      {available ? (
        <>
          <div className="report-pair">
            <span className="capitalize">{overall || "Sentiment score"}</span>
            <strong>{score.toFixed(2)}</strong>
          </div>
          <meter min="-1" max="1" value={score} aria-label="Estimated tone from negative to positive" />
          <div className="report-pair text-muted-foreground"><span>Negative</span><span>Positive</span></div>
          <p>This estimate reflects the transcript and may miss context or sarcasm.</p>
        </>
      ) : <p>There isn’t enough information to estimate tone.</p>}
    </section>
  );
}
