"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import PageHeading from "../layout/PageHeading";
import IntegrationIcon from "./IntegrationIcon";
import { integrationCatalog } from "./data/catalog";
import { fetchUserIntegrations } from "./services/integration.service";
import { useAuth } from "@/context/AuthContext";

export default function IntegrationPage() {
  const { user } = useAuth();
  const preferred = user?.onboarding?.preferredIntegrations ?? [];
  const [connections, setConnections] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchUserIntegrations().then(items => {
      if (active) setConnections(items);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  const isConnected = id => connections?.some(item =>
    item.provider === id && item.status === "connected" &&
    (id !== "slack" || item.config?.webhookConfigured)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-7">
      <PageHeading title="Integrations" art="integrations">
        Connect the tools you use with your meeting workspace.
      </PageHeading>
      {failed && <p role="alert" className="text-sm text-destructive">
        Couldn’t check connection status.{" "}
        <button className="underline" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Retry</button>
      </p>}
      {[true, false].map(available => (
        <section key={String(available)} className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">{available ? "Available now" : "Planned integrations"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {available ? "Set up a connection or manage an existing one." : "These integrations aren’t available to connect yet."}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {integrationCatalog.filter(item => item.available === available).map(item => {
              const connected = isConnected(item.id);
              if (available) return (
                <article key={item.id} className="flex min-w-0 flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 sm:col-span-2 xl:col-span-3">
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl border bg-background">
                    <IntegrationIcon provider={item.id} className="size-8" />
                  </span>
                  <div className="min-w-0 flex-1 basis-48">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold">{item.name}</h3>
                      {connected && <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                        <CheckCircle2 size={16} /> Connected
                      </span>}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                    {preferred.includes(item.id) && <p className="mt-1 text-sm text-muted-foreground">Selected during setup</p>}
                  </div>
                  <Link href={`/integrations/${item.id}`}
                    className="desk-action border bg-background text-primary hover:bg-accent">
                    {connected ? "Manage connection" : "Set up " + item.name} <ArrowRight size={16} />
                  </Link>
                </article>
              );
              return (
                <article key={item.id} className="flex min-w-0 flex-col rounded-2xl border bg-card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl border bg-background">
                      <IntegrationIcon provider={item.id} className="size-7" />
                    </span>
                    <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">Planned</span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold">{item.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{item.category}</p>
                  <p className="mb-4 mt-3 flex-1 text-sm leading-relaxed">{item.description}</p>
                  {preferred.includes(item.id) && <p className="mb-3 text-sm text-muted-foreground">Selected during setup</p>}
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
