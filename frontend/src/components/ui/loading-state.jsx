import styles from "./loading-state.module.css";

export function MeetMindLoaderMark({ size = "compact" }) {
  return (
    <span
      aria-hidden="true"
      className={`${styles.mark} ${size === "large" ? styles.large : ""}`}
    >
      {Array.from({ length: 5 }, (_, index) => (
        <span key={index} className={styles.bar} />
      ))}
    </span>
  );
}

export function LoadingState({ message = "Loading…", fullscreen = false }) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center gap-3 bg-background p-4 text-center text-sm text-muted-foreground ${fullscreen ? "min-h-dvh" : "min-h-48"}`}
    >
      <MeetMindLoaderMark />
      {message}
    </div>
  );
}
