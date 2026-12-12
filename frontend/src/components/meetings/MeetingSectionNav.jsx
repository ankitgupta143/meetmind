"use client";

import { motion } from "framer-motion";
import { BrainCircuit, FileText, CheckSquare, Target, BarChart3, Bot } from "lucide-react";

export default function MeetingSectionNav({ activeTab, onChange, insights }) {
  const sections = [
    { id: "summary", title: "AI Summary", icon: BrainCircuit, count: insights?.summary?.keyTakeaways?.length },
    { id: "transcript", title: "Transcript", icon: FileText },
    { id: "actions", title: "Action Items", icon: CheckSquare, count: insights?.actionItems?.length },
    { id: "decisions", title: "Decisions", icon: Target, count: insights?.decisions?.length },
    { id: "analytics", title: "Analytics", icon: BarChart3 },
    { id: "assistant", title: "AI Assistant", icon: Bot },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-2 shadow-xs">
      <label className="block px-1 md:hidden">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">Meeting section</span>
        <select
          value={activeTab}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-11 w-full rounded-lg border border-border bg-surface-raised px-3 text-foreground"
        >
          {sections.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>

      <nav aria-label="Meeting sections" className="hidden flex-wrap gap-1 md:flex">
        {sections.map(({ id, title, icon: Icon, count }) => {
          const active = id === activeTab;

          return (
            <button
              key={id}
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => onChange(id)}
              className={`relative inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
              }`}
            >
              {active && (
                <motion.span
                  aria-hidden="true"
                  layoutId="meetingWorkspaceActiveTab"
                  className="absolute inset-0 rounded-xl border border-primary/35 bg-primary/15"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <Icon size={16} aria-hidden="true" className="relative" />
              <span className="relative">{title}</span>
              {count > 0 && (
                <span className="relative rounded-full bg-surface-raised px-1.5 py-0.5 text-xs text-muted-foreground">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
