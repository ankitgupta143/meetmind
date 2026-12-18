"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, AudioLines, CheckCircle2, Hash, LockKeyhole } from "lucide-react";
import IntegrationIcon from "./IntegrationIcon";
import {
  connectIntegration, disconnectIntegration, fetchUserIntegrations, updateIntegrationConfig,
} from "./services/integration.service";

function SlackExample() {
  return (
    <figure className="rounded-2xl bg-accent p-4 sm:p-6">
      <figcaption className="mb-4 text-sm font-medium">Example Slack message</figcaption>
      <div className="overflow-hidden rounded-xl border bg-card text-sm">
        <div className="flex items-center gap-2 bg-[#402647] px-5 py-4 font-semibold text-[#fff8ef]">
          <Hash size={17} /> product-launch
        </div>
        <div className="p-5">
          <div className="mb-4 flex items-center gap-2 font-semibold">
            <AudioLines className="text-primary" /> MeetMind
          </div>
          <div className="space-y-4 border-l-2 border-primary pl-4 leading-relaxed">
            <h3 className="text-lg font-semibold">Product launch sync</h3>
            <p>We’ll collect feedback from a small group before opening the beta to everyone.</p>
            <div><strong>Action item</strong><p>Jordan Lee · Send the launch plan by Friday.</p></div>
            <div><strong>Decision</strong><p>Invite 20 existing customers first.</p></div>
          </div>
        </div>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Your webhook determines the channel. The example above uses fictional meeting notes.</p>
    </figure>
  );
}

export default function SlackIntegrationPage() {
  const [connection, setConnection] = useState(null);
  const [mode, setMode] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const ready = Boolean(connection?.config?.webhookConfigured);

  useEffect(() => {
    let ignore = false;
    fetchUserIntegrations().then(items => {
      if (ignore) return;
      setConnection(items.find(item => item.provider === "slack") ?? null);
      setMode("view");
    }).catch(() => { if (!ignore) setMode("failed"); });
    return () => { ignore = true; };
  }, [attempt]);

  function changeMode(next) {
    setMode(next);
    setUrl("");
    setError("");
    setNotice("");
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "disconnect") {
        await disconnectIntegration("slack");
        setConnection(null);
        setNotice("Slack disconnected.");
      } else {
        const config = { webhookUrl: url.trim() };
        const saved = connection
          ? await updateIntegrationConfig("slack", config)
          : await connectIntegration("slack", { name: "Slack", config });
        if (!saved?.config?.webhookConfigured) throw new Error();
        setConnection(saved);
        setNotice("Webhook saved. Nothing has been posted.");
      }
      setUrl("");
      setMode("view");
    } catch {
      setError(mode === "disconnect" ? "Could not disconnect Slack. Try again." :
        "Could not save the webhook. Check the Slack URL and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <Link href="/integrations" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
        <ArrowLeft size={16} /> All integrations
      </Link>
      <div className="flex items-center gap-4">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl border bg-card">
          <IntegrationIcon provider="slack" className="size-9" />
        </span>
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl">Slack</h1>
          <p className="mt-2 text-sm text-muted-foreground">Send a reviewed meeting recap to a Slack channel.</p>
        </div>
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[1.1fr_1fr]">
        <section className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
          {mode === "loading" ? <p role="status">Checking Slack connection…</p> :
            mode === "failed" ? (
              <div role="alert">Could not load Slack settings.
                <button className="ml-3 text-primary underline" onClick={() => {
                  setMode("loading");
                  setAttempt(attempt + 1);
                }}>Retry</button>
              </div>
            ) : (
              <>
                <h2 className="flex items-center gap-2 text-xl font-semibold">
                  {ready && <CheckCircle2 className="text-primary" />}
                  {ready ? "Slack webhook configured" : "Connect a channel"}
                </h2>
                {mode === "disconnect" ? (
                  <form onSubmit={save} className="space-y-4">
                    <p>Disconnect Slack? Existing posts will stay in Slack. To share again, you’ll need to reconnect.</p>
                    <button disabled={busy} className="desk-action bg-rose-700 text-[#fff]">Confirm disconnect</button>
                    <button type="button" disabled={busy} className="ml-4" onClick={() => changeMode("view")}>Cancel</button>
                  </form>
                ) : ready && mode === "view" ? (
                  <>
                    <p className="text-sm text-muted-foreground">Choose a meeting and review the recap before posting. To change channels, replace the webhook.</p>
                    <Link className="desk-action bg-primary text-primary-foreground" href="/meetings">Choose a meeting <ArrowUpRight size={16} /></Link>
                    <div className="flex flex-wrap gap-5 text-sm font-medium">
                      <button className="text-primary" onClick={() => changeMode("edit")}>Replace webhook</button>
                      <button className="text-destructive" onClick={() => changeMode("disconnect")}>Disconnect Slack</button>
                    </div>
                  </>
                ) : (
                  <form className="space-y-4 text-sm" onSubmit={save}>
                    <p>In Slack, create an incoming webhook for the channel where you want to share meeting notes.</p>
                    <a href="https://api.slack.com/messaging/webhooks" target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-primary underline underline-offset-4">
                      Slack webhook setup guide <ArrowUpRight size={16} />
                    </a>
                    <label className="block font-medium">Incoming webhook URL
                      <input type="password" autoComplete="off" required value={url} disabled={busy}
                        onChange={event => setUrl(event.target.value)} placeholder="https://hooks.slack.com/services/…"
                        className="mt-2 block h-12 w-full rounded-lg border border-input bg-background px-3 text-base" />
                    </label>
                    <p className="flex gap-2 text-muted-foreground"><LockKeyhole size={16} className="mt-0.5 shrink-0" />
                      Keep this URL private. Anyone with it can post to the channel.</p>
                    <button disabled={busy || !url.trim()} className="desk-action bg-primary text-primary-foreground disabled:opacity-50">
                      {busy ? "Saving…" : ready ? "Save replacement" : "Connect Slack"}
                    </button>
                    {ready && <button type="button" disabled={busy} className="ml-4" onClick={() => changeMode("view")}>Cancel</button>}
                  </form>
                )}
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                {notice && <p role="status" className="text-sm text-primary">{notice}</p>}
              </>
            )}
          <div className="border-t pt-5 text-sm">
            <h3 className="font-semibold">How to share a recap</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-muted-foreground">
              <li>Open a processed meeting and check the summary, tasks and decisions.</li>
              <li>Select <strong>Post to Slack</strong> and add an optional note.</li>
              <li>Confirm to send. MeetMind never posts a recap automatically.</li>
            </ol>
          </div>
        </section>
        <SlackExample />
      </div>
    </div>
  );
}
