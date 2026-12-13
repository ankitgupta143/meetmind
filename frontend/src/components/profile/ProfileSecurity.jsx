"use client";

import {
  ChevronRight,
  KeyRound,
  Laptop,
  ShieldCheck,
  Trash2,
} from "lucide-react";

const options = [
  {
    title: "Change Password",
    description: "Update your master password regularly.",
    icon: KeyRound,
  },
  {
    title: "Two-factor authentication",
    description: "Hardware token or authenticator app protection.",
    icon: ShieldCheck,
  },
  {
    title: "Active Sessions",
    description: "Review devices currently connected to MeetMind.",
    icon: Laptop,
  },
];

const ProfileSecurity = ({ onAction }) => (
  <section className="rounded-[2rem] border border-border bg-card p-6 shadow-xl">
    <h2 className="text-base font-bold text-card-foreground">
      Security & Authentication
    </h2>
    <p className="mt-0.5 text-xs text-muted-foreground">
      Manage multi-factor access and protect workspace data.
    </p>
    <div className="mt-4 divide-y divide-border">
      {options.map(({ title, description, icon: Icon }) => (
        <button
          type="button"
          onClick={() => onAction(title)}
          key={title}
          className="flex w-full cursor-pointer items-center gap-3 px-2 py-3.5 text-left text-card-foreground transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-primary">
            <Icon aria-hidden="true" className="size-4" />
          </span>
          <span className="flex-1">
            <span className="block text-xs font-bold">{title}</span>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">
              {description}
            </span>
          </span>
          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ))}
    </div>
    <button
      type="button"
      onClick={() => onAction("Delete account")}
      className="mt-5 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-destructive hover:underline"
    >
      <Trash2 className="size-3.5" />
      <span>Delete Account Data</span>
    </button>
  </section>
);

export default ProfileSecurity;
