"use client";

import { useState } from "react";
import { Check, FileText, ListChecks, MessageSquare } from "lucide-react";

const views = [
  { name: "Recap", icon: FileText },
  { name: "Transcript", icon: MessageSquare },
  { name: "Action items", icon: ListChecks },
];

export default function ProductPreview() {
  const [view, setView] = useState("Recap");

  return (
    <figure className="min-w-0 rounded-3xl border border-border bg-gradient-to-br from-primary/20 via-card to-primary/10 p-3 sm:p-5">
      <div className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-lg">
        <header className="border-b border-border px-4 py-4 sm:px-5">
          <p className="text-xs font-semibold text-muted-foreground">Example meeting</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">Product launch sync</h2>
        </header>
        <div role="group" aria-label="Meeting preview view" className="flex flex-wrap gap-1 border-b border-border px-2 py-2 sm:px-4">
          {views.map(({ name, icon: Icon }) => (
            <button
              key={name}
              type="button"
              aria-pressed={view === name}
              onClick={() => setView(name)}
              className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground sm:px-3 sm:text-sm"
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              {name}
            </button>
          ))}
        </div>
        <div aria-live="polite" className="min-h-52 p-4 text-sm leading-relaxed sm:p-5">
          <div key={view} className="motion-enter space-y-4">
            {view === "Recap" && (
              <>
                <div>
                  <h3 className="font-semibold">Executive summary</h3>
                  <p className="mt-1 text-muted-foreground">The team agreed to run a small beta before opening the launch to all customers.</p>
                </div>
                <div className="rounded-xl border border-border bg-muted p-3">
                  <h3 className="flex items-center gap-2 font-semibold">
                    <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />
                    Key decision
                  </h3>
                  <p className="mt-1 text-muted-foreground">Invite 20 existing customers to the first beta.</p>
                </div>
              </>
            )}
            {view === "Transcript" && (
              <ol className="space-y-3">
                <li>
                  <p className="font-semibold">Maya Chen <span className="ml-1 font-mono text-xs text-primary">04:12</span></p>
                  <p className="text-muted-foreground">Let’s invite 20 existing customers for the first beta.</p>
                </li>
                <li className="border-t border-border pt-3">
                  <p className="font-semibold">Jordan Lee <span className="ml-1 font-mono text-xs text-primary">04:28</span></p>
                  <p className="text-muted-foreground">I’ll send the revised launch plan by Friday.</p>
                </li>
              </ol>
            )}
            {view === "Action items" && (
              <ul className="space-y-3">
                <li className="rounded-xl border border-border bg-muted p-3">
                  <p className="font-semibold">Send the revised launch plan</p>
                  <p className="text-muted-foreground">Jordan Lee · Due Friday</p>
                </li>
                <li className="rounded-xl border border-border bg-muted p-3">
                  <p className="font-semibold">Draft the beta invite list</p>
                  <p className="text-muted-foreground">Maya Chen</p>
                </li>
              </ul>
            )}
          </div>
        </div>
      </div>
    </figure>
  );
}
