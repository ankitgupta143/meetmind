// Stop scheduling work and wait for the current job before closing the database.
export function startPollingWorker(run, intervalMs, errorMessage) {
  let stopping = false;
  let timer;
  let active;
  const tick = () => {
    if (stopping) return;
    active = Promise.resolve().then(run).catch(() => console.error(errorMessage)).finally(() => {
      if (!stopping) timer = setTimeout(tick, intervalMs);
    });
  };
  tick();
  return async () => {
    stopping = true;
    clearTimeout(timer);
    await active;
  };
}
