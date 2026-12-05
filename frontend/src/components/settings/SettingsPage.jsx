"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { useTheme } from "next-themes";
import {
  Bell,
  Bot,
  Check,
  ChevronRight,
  Info,
  KeyRound,
  Laptop,
  Link2,
  Loader2,
  Lock,
  Palette,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { updateSettingsApi } from "./services/settings.service";
import ChangePasswordModal from "./modals/ChangePasswordModal";
import ActiveSessionsModal from "./modals/ActiveSessionsModal";
import TwoFactorModal from "./modals/TwoFactorModal";
import DeleteAccountModal from "./modals/DeleteAccountModal";
import { fetchUserIntegrations } from "../integrations/services/integration.service";

const tabs = [
  ["profile", "Profile", UserRound],
  ["appearance", "Appearance", Palette],
  ["notifications", "Notifications", Bell],
  ["ai", "AI Preferences", Bot],
  ["security", "Security", Lock],
  ["integrations", "Integrations", Link2],
  ["about", "About", Info],
];

const Toggle = ({ checked, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={`relative h-6 w-11 rounded-full transition-colors cursor-pointer ${
      checked
        ? "bg-indigo-600 shadow-md shadow-indigo-600/30"
        : "bg-muted border border-border"
    }`}
  >
    <span
      className={`absolute top-1 size-4 rounded-full bg-white shadow-sm transition-all ${
        checked ? "left-6" : "left-1"
      }`}
    />
  </button>
);

const Choice = ({ checked, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="flex items-center gap-2.5 text-xs font-semibold text-foreground/90 cursor-pointer"
  >
    <span
      className={`flex size-4 items-center justify-center rounded-full border ${
        checked ? "border-indigo-500 bg-indigo-500/20" : "border-border"
      }`}
    >
      {checked && <span className="size-2 rounded-full bg-indigo-500 shadow-xs" />}
    </span>
    {label}
  </button>
);

const SectionHeading = ({ title, description }) => (
  <div className="mb-6">
    <h2 className="text-xl font-bold tracking-tight text-foreground">{title}</h2>
    {description && (
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    )}
  </div>
);

const normalizeUiAiModel = (model) => {
  if (model === "gemini-pro" || model === "gpt-oss-120b" || model === "openai/gpt-oss-120b") {
    return "gpt-oss-120b";
  }
  return "gpt-oss-20b";
};

function SettingsContent({ user, updateUser }) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const validTabs = [
    "profile",
    "appearance",
    "notifications",
    "ai",
    "security",
    "integrations",
    "about",
  ];
  const [active, setActive] = useState(() =>
    validTabs.includes(tabParam) ? tabParam : "appearance"
  );
  const { theme, setTheme } = useTheme();

  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [activeSessionsOpen, setActiveSessionsOpen] = useState(false);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  const [integrationsList, setIntegrationsList] = useState([]);

  useEffect(() => {
    let isMounted = true;
    fetchUserIntegrations()
      .then((data) => {
        if (isMounted) setIntegrationsList(Array.isArray(data) ? data : []);
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const userSettings = user?.settings || {};

  const [accent, setAccent] = useState(
    () => userSettings.appearance?.accentColor || "purple"
  );
  const [aiModel, setAiModel] = useState(
    () => normalizeUiAiModel(userSettings.ai?.model)
  );
  const [summaryStyle, setSummaryStyle] = useState(
    () => userSettings.ai?.summaryStyle || "balanced"
  );
  const [responseTone, setResponseTone] = useState(
    () => userSettings.ai?.responseTone || "professional"
  );
  const [isSaving, setIsSaving] = useState(false);

  const [settings, setSettings] = useState(() => ({
    animations: userSettings.appearance?.animations ?? true,
    compact: userSettings.appearance?.compactView ?? false,
    meeting: userSettings.notifications?.meetingReady ?? true,
    summary: userSettings.notifications?.summaryReady ?? true,
    digest: userSettings.notifications?.weeklyDigest ?? true,
    mentions: userSettings.notifications?.mentions ?? true,
    workspace: userSettings.notifications?.workspaceUpdates ?? true,
    inApp: userSettings.notifications?.inApp ?? true,
    autoSummary: userSettings.ai?.autoSummary ?? true,
    actionItems: userSettings.ai?.autoActionItems ?? true,
    decisions: userSettings.ai?.autoDecisions ?? true,
    analytics: userSettings.ai?.autoAnalytics ?? true,
  }));

  const toggle = (key, value) =>
    setSettings((current) => ({ ...current, [key]: value }));

  const field = (label, children, key) => (
    <div key={key || label} className="flex items-center justify-between gap-6 py-3.5">
      <span className="text-xs font-semibold text-foreground/90">{label}</span>
      {children}
    </div>
  );

  const handleSaveChanges = async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      const payload = {
        appearance: {
          theme: theme || "system",
          accentColor: accent,
          animations: settings.animations,
          compactView: settings.compact,
        },
        notifications: {
          email: settings.meeting || settings.summary || settings.digest,
          push: settings.mentions || settings.workspace,
          inApp: settings.inApp,
          meetingReady: settings.meeting,
          summaryReady: settings.summary,
          mentions: settings.mentions,
          weeklyDigest: settings.digest,
          workspaceUpdates: settings.workspace,
        },
        ai: {
          model: aiModel,
          summaryStyle: summaryStyle,
          responseTone: responseTone,
          autoSummary: settings.autoSummary,
          autoActionItems: settings.actionItems,
          autoDecisions: settings.decisions,
          autoAnalytics: settings.analytics,
        },
      };

      const updatedUser = await updateSettingsApi(payload);
      if (updatedUser) {
        updateUser(updatedUser);
      }

      toast.success("Settings saved successfully!");
    } catch (error) {
      console.error("[Settings] Failed to save settings:", error);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to save settings. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const userDisplayName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() ||
    "Authenticated Member";
  const userRoleTitle = user?.profile?.jobTitle
    ? `${user.profile.jobTitle} · ${user?.email ?? ""}`
    : user?.email ?? "";

  const content = {
    profile: (
      <>
        <SectionHeading
          title="Account Profile"
          description="Manage your personal information and preferences."
        />
        <div className="rounded-2xl border border-border bg-surface-raised/40 p-5">
          <p className="text-sm font-bold text-foreground">{userDisplayName}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{userRoleTitle}</p>
          <Link
            href="/profile"
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <span>Manage detailed profile</span>
            <ChevronRight className="size-3.5" />
          </Link>
        </div>
      </>
    ),

    appearance: (
      <>
        <SectionHeading
          title="Appearance & Themes"
          description="Personalize your MeetMind interface aesthetics."
        />
        <div className="space-y-6">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Color Theme
            </p>
            <div className="flex flex-wrap gap-5">
              {[
                ["Dark (Default)", "dark"],
                ["Light", "light"],
                ["System", "system"],
              ].map(([item, value]) => (
                <Choice
                  key={value}
                  label={item}
                  checked={theme === value}
                  onClick={() => setTheme(value)}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Accent Color Aura
            </p>
            <div className="flex flex-wrap gap-2.5">
              {[
                ["purple", "bg-indigo-500", "Cyber Indigo"],
                ["blue", "bg-cyan-500", "Electric Cyan"],
                ["emerald", "bg-emerald-500", "Emerald Glow"],
              ].map(([key, color, label]) => (
                <button
                  type="button"
                  key={key}
                  onClick={() => {
                    setAccent(key);
                    document.documentElement.setAttribute("data-accent", key);
                    try {
                      localStorage.setItem("meetmind_accent_color", key);
                    } catch (_) {}
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                    accent === key
                      ? "border-indigo-500/50 bg-indigo-500/15 text-primary dark:text-white"
                      : "border-border bg-surface-raised text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                  }`}
                >
                  <span className={`size-2.5 rounded-full ${color}`} />
                  {label}
                  {accent === key && <Check className="size-3.5 text-indigo-500" />}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-border rounded-2xl border border-border bg-surface-raised/40 px-5">
            {field(
              "Enable silky 60fps animations",
              <Toggle
                checked={settings.animations}
                onChange={(value) => toggle("animations", value)}
              />,
              "animations"
            )}
            {field(
              "Compact workspace grid",
              <Toggle
                checked={settings.compact}
                onChange={(value) => toggle("compact", value)}
              />,
              "compact"
            )}
          </div>
        </div>
      </>
    ),

    notifications: (
      <>
        <SectionHeading
          title="Notification Preferences"
          description="Choose how and when MeetMind keeps you updated."
        />
        <div className="space-y-6">
          {[
            [
              "Email Notifications",
              [
                ["Meeting Completed & Transcribed", "meeting"],
                ["AI Executive Summary Ready", "summary"],
                ["Weekly Intelligence Digest", "digest"],
              ],
            ],
            [
              "Push Alerts",
              [
                ["Speaker Mentions & Assigned Tasks", "mentions"],
                ["Workspace Activity Updates", "workspace"],
              ],
            ],
            [
              "In-App Drawer",
              [["In-App Notification Drawer Badges", "inApp"]],
            ],
          ].map(([title, items]) => (
            <div key={title}>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                {title}
              </p>
              <div className="divide-y divide-border rounded-2xl border border-border bg-surface-raised/40 px-5">
                {items.map(([label, key]) =>
                  field(
                    label,
                    <Toggle
                      checked={settings[key]}
                      onChange={(value) => toggle(key, value)}
                    />,
                    key
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      </>
    ),

    ai: (
      <>
        <SectionHeading
          title="AI Synthesis Engine"
          description="Set defaults for transcription, diarization and automated summary generation."
        />
        <div className="space-y-5">
          <div>
            <label
              htmlFor="primary-llm-select"
              className="block text-xs font-bold uppercase tracking-wider text-muted-foreground"
            >
              Primary LLM Provider
            </label>
            <select
              id="primary-llm-select"
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value)}
              className="mt-2 h-10 w-full rounded-xl border border-border bg-surface-raised px-3 text-xs text-foreground outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="gpt-oss-20b" className="bg-popover text-popover-foreground">
                Fast Synthesis (GPT-OSS 20B)
              </option>
              <option value="gpt-oss-120b" className="bg-popover text-popover-foreground">
                Deep Analysis (GPT-OSS 120B)
              </option>
            </select>
          </div>

          <div>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Executive Summary Style
            </p>
            <div className="flex flex-wrap gap-4">
              <Choice
                label="Bullet Points"
                checked={summaryStyle === "short"}
                onClick={() => setSummaryStyle("short")}
              />
              <Choice
                label="Balanced Synthesis"
                checked={summaryStyle === "balanced"}
                onClick={() => setSummaryStyle("balanced")}
              />
              <Choice
                label="Comprehensive Report"
                checked={summaryStyle === "detailed"}
                onClick={() => setSummaryStyle("detailed")}
              />
            </div>
          </div>

          <div>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Assistant Response Tone
            </p>
            <div className="flex flex-wrap gap-4">
              <Choice
                label="Professional"
                checked={responseTone === "professional"}
                onClick={() => setResponseTone("professional")}
              />
              <Choice
                label="Friendly"
                checked={responseTone === "friendly"}
                onClick={() => setResponseTone("friendly")}
              />
              <Choice
                label="Concise"
                checked={responseTone === "concise"}
                onClick={() => setResponseTone("concise")}
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Automated Synthesis Triggers
            </p>
            <div className="divide-y divide-border rounded-2xl border border-border bg-surface-raised/40 px-5">
              {[
                ["Auto-Generate Summary", "autoSummary"],
                ["Extract Action Items & Deadlines", "actionItems"],
                ["Identify Key Strategic Decisions", "decisions"],
                ["Compute Tonal & Topic Analytics", "analytics"],
              ].map(([label, key]) =>
                field(
                  label,
                  <Toggle
                    checked={settings[key]}
                    onChange={(value) => toggle(key, value)}
                  />,
                  key
                )
              )}
            </div>
          </div>
        </div>
      </>
    ),

    security: (
      <>
        <SectionHeading
          title="Security & Access"
          description="Manage your password, two-factor authentication, and active sessions."
        />
        <div className="divide-y divide-border rounded-2xl border border-border bg-surface-raised/40 px-5">
          {[
            [
              "Change Password",
              "Update your secret password.",
              KeyRound,
              () => setChangePasswordOpen(true),
            ],
            [
              "Two-factor Authentication",
              "Hardware / Authenticator app.",
              ShieldCheck,
              () => setTwoFactorOpen(true),
            ],
            [
              "Active Sessions",
              "Review current signed-in devices.",
              Laptop,
              () => setActiveSessionsOpen(true),
            ],
          ].map(([title, description, Icon, onClickHandler]) => (
            <button
              type="button"
              key={title}
              onClick={onClickHandler}
              className="flex w-full items-center gap-3.5 py-4 text-left transition hover:bg-surface-hover/50 cursor-pointer"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-primary">
                <Icon size={16} />
              </div>
              <span className="flex-1">
                <span className="block text-xs font-bold text-foreground">{title}</span>
                <span className="block text-[11px] text-muted-foreground">{description}</span>
              </span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-rose-500/20 bg-rose-500/[0.06] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-rose-400">Danger Zone</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Permanently delete your account and all recordings, transcripts, and AI chats.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeleteAccountOpen(true)}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-rose-500/30 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/25 hover:text-rose-300 cursor-pointer"
          >
            <Trash2 className="size-3.5" />
            <span>Delete Account</span>
          </button>
        </div>
      </>
    ),

    integrations: (
      <>
        <SectionHeading
          title="Connected Services"
          description="Check Slack summary delivery and connected workspace services."
        />
        <div className="divide-y divide-border rounded-2xl border border-border bg-surface-raised/40 px-5">
          {[
            { name: "Slack Workspace", provider: "slack" },
          ].map(({ name, provider }) => {
            const isConnected = integrationsList.some(
              (i) => i.provider === provider && i.status === "connected"
            );
            return (
              <div key={name} className="flex items-center justify-between py-3.5">
                <span className="text-xs font-semibold text-foreground">{name}</span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                    isConnected
                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-300"
                      : "bg-surface-raised border-border text-muted-foreground"
                  }`}
                >
                  {isConnected ? "✓ Connected" : "Not Linked"}
                </span>
              </div>
            );
          })}
        </div>
        <Link
          href="/integrations"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
        >
          <span>Manage Integrations</span>
          <ChevronRight className="size-3.5" />
        </Link>
      </>
    ),

    about: (
      <>
        <SectionHeading
          title="About MeetMind"
          description="Application build environment and system diagnostic specs."
        />
        <div className="divide-y divide-border rounded-2xl border border-border bg-surface-raised/40 px-5">
          {[
            ["App Release", "v2.4.0-obsidian"],
            ["Frontend Framework", "Next.js (Turbopack)"],
            ["Styling System", "Neo-Glass Obsidian CSS"],
            ["Motion Engine", "Framer Motion"],
            ["AI Engine", "Groq Whisper & Deepgram Nova-3"],
          ].map(([key, value]) => (
            <div key={key} className="flex justify-between py-3 text-xs">
              <span className="text-muted-foreground">{key}</span>
              <span className="font-mono font-bold text-foreground">{value}</span>
            </div>
          ))}
        </div>
      </>
    ),
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
          <Sparkles size={14} className="text-primary" />
          <span>System Preferences</span>
        </div>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Control your MeetMind experience, AI engine defaults and visual theme.
        </p>
      </div>

      <div className="grid min-w-0 gap-6 xl:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-border bg-card p-3 shadow-xs">
          {tabs.map(([id, label, Icon]) => {
            const isActive = active === id;
            return (
              <button
                type="button"
                key={id}
                onClick={() => setActive(id)}
                className={`relative mb-1 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "text-white"
                    : "text-muted-foreground hover:bg-surface-hover hover:text-foreground"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="settingsActiveTabPill"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 shadow-md shadow-indigo-600/30"
                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                  />
                )}
                <Icon className="relative z-10 size-4" />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </aside>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
          {content[active]}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveChanges}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-indigo-600/40 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Saving Changes...</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </section>
      </div>

      {/* Security Modals */}
      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        user={user}
      />
      <ActiveSessionsModal
        isOpen={activeSessionsOpen}
        onClose={() => setActiveSessionsOpen(false)}
      />
      <TwoFactorModal
        isOpen={twoFactorOpen}
        onClose={() => setTwoFactorOpen(false)}
        user={user}
        onUpdateUser={updateUser}
      />
      <DeleteAccountModal
        isOpen={deleteAccountOpen}
        onClose={() => setDeleteAccountOpen(false)}
        user={user}
      />
    </div>
  );
}

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Loader2 className="size-6 animate-spin text-indigo-500" />
        </div>
      }
    >
      <SettingsContent
        key={user?.id || user?._id || "guest"}
        user={user}
        updateUser={updateUser}
      />
    </Suspense>
  );
}
