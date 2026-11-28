"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CloudUpload,
  FileAudio,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { MAX_UPLOAD_MB, MAX_UPLOAD_SIZE } from "@/constants/upload";
import { apps, platforms, roles } from "./data/onboarding";
import { uploadFirstMeetingApi } from "./services/onboarding.service";


const ALLOWED_EXTENSIONS = [".mp3", ".wav", ".m4a", ".mp4", ".mov"];

const Card = ({ selected, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer ${
      selected
        ? "border-indigo-500/60 bg-indigo-500/15 shadow-md shadow-indigo-500/20"
        : "border-white/[0.08] bg-slate-900/50 hover:border-white/20 hover:bg-slate-900/80"
    }`}
  >
    {selected && (
      <span className="absolute right-3 top-3 flex size-4 items-center justify-center rounded-full bg-indigo-600 text-white">
        <Check className="size-2.5 stroke-[3]" />
      </span>
    )}
    {children}
  </button>
);

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [role, setRole] = useState("");
  const [platform, setPlatform] = useState("");
  const [connected, setConnected] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, loading, completeOnboarding } = useAuth();
  const router = useRouter();

  if (loading || !user) {
    return (
      <main className="relative flex min-h-dvh items-center justify-center bg-[#080c14] p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-8 animate-spin text-indigo-400" />
          <p className="text-xs text-slate-400">Verifying session...</p>
        </div>
      </main>
    );
  }

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_UPLOAD_SIZE) {
      toast.error(`Choose a recording up to ${MAX_UPLOAD_MB} MB.`);
      return;
    }

    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      toast.error("Unsupported format. Please select an MP3, WAV, M4A, MP4, or MOV file.");
      return;
    }

    setSelectedFile(file);
    toast.success(`Selected "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB)`);
  };

  const removeFile = (e) => {
    e.stopPropagation();
    setSelectedFile(null);
    setUploadProgress(0);
  };

  const finishOnboarding = async (uploadRecording = false) => {
    setIsSubmitting(true);
    try {
      // 1. If file is selected and user opted to upload, ingest the meeting
      if (uploadRecording && selectedFile) {
        toast.info("Uploading your first recording...");
        await uploadFirstMeetingApi(selectedFile, (progress) => {
          setUploadProgress(progress);
        });
      }

      // 2. Persist onboarding preferences in MongoDB
      await completeOnboarding({
        role: role || undefined,
        platform: platform || undefined,
        connectedApps: connected,
      });

      toast.success("Workspace configured! Welcome to MeetMind.");
      router.push("/dashboard");
    } catch (err) {
      console.error("Onboarding completion error:", err);
      toast.error(
        err.response?.data?.message || err.message || "Failed to complete onboarding."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const next = () => {
    if (step === 2 && !role) {
      return toast.error("Choose the role that best fits you.");
    }
    if (step === 3 && !platform) {
      return toast.error("Choose your primary meeting platform.");
    }
    if (step === 5) {
      return finishOnboarding(!!selectedFile);
    }
    setStep((current) => current + 1);
  };

  const toggle = (id) =>
    setConnected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );

  const screens = {
    1: (
      <div className="text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white shadow-xl shadow-indigo-600/30">
          <Sparkles className="size-7" />
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-widest text-indigo-400">
          Welcome to MeetMind AI
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          Make every conversation actionable.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-xs sm:text-sm leading-relaxed text-slate-400">
          Let&apos;s personalize your workspace with your preferred tools and AI synthesis workflows.
        </p>
      </div>
    ),
    2: (
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">What is your primary role?</h2>
        <p className="mt-1 text-xs text-slate-400">
          We&apos;ll tailor summaries, prompt templates, and insights to your workflow.
        </p>
        <div className="mt-6 grid gap-2 min-[375px]:grid-cols-2 sm:gap-3">
          {roles.map((item) => {
            const id = typeof item === "string" ? item.toLowerCase() : item.id;
            const label = typeof item === "string" ? item : item.label;
            const description = typeof item === "object" ? item.description : "";
            return (
              <Card
                key={id}
                selected={role === id}
                onClick={() => setRole(id)}
              >
                <p className="text-xs font-bold text-white">{label}</p>
                {description && (
                  <p className="mt-0.5 text-[11px] text-slate-400">{description}</p>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    ),
    3: (
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Select your meeting platform</h2>
        <p className="mt-1 text-xs text-slate-400">
          Where do most of your team conversations happen?
        </p>
        <div className="mt-6 grid gap-2 min-[375px]:grid-cols-2 sm:gap-3">
          {platforms.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.id}
                selected={platform === item.id}
                onClick={() => setPlatform(item.id)}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  {Icon && (
                    <span className="flex size-6 items-center justify-center rounded-lg bg-white/5 text-indigo-400 shrink-0">
                      <Icon className="size-3.5" />
                    </span>
                  )}
                  <p className="text-xs font-bold text-white">{item.name}</p>
                </div>
                {item.description && (
                  <p className="text-[11px] text-slate-400">{item.description}</p>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    ),
    4: (
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Connect workspace apps</h2>
        <p className="mt-1 text-xs text-slate-400">
          Sync action items, transcripts, and reports directly to your productivity stack.
        </p>
        <div className="mt-6 space-y-2.5">
          {apps.map((item) => {
            const isConnected = connected.includes(item.id);
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-slate-900/50 p-3.5"
              >
                <div className="flex items-center gap-3">
                  {Icon && (
                    <span className="flex size-9 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-indigo-400 shrink-0">
                      <Icon className="size-4" />
                    </span>
                  )}
                  <div>
                    <p className="text-xs font-bold text-white">{item.name}</p>
                    {item.description && (
                      <p className="mt-0.5 text-[11px] text-slate-400">{item.description}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggle(item.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    isConnected
                      ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                      : "bg-indigo-600 text-white hover:bg-indigo-500"
                  }`}
                >
                  {isConnected ? "Connected" : "Connect"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    ),
    5: (
      <div className="text-center">
        <h2 className="text-2xl font-bold tracking-tight text-white">Upload your first recording</h2>
        <p className="mt-1 text-xs text-slate-400">
          Upload an audio or video file to test transcription & AI summary generation (or skip to dashboard).
        </p>

        {selectedFile ? (
          <div className="mt-6 rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-5 text-left transition">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 shrink-0">
                  <FileAudio className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white wrap-anywhere">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB &bull; Ready to ingest
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={removeFile}
                disabled={isSubmitting}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer disabled:opacity-50"
              >
                <X className="size-4" />
              </button>
            </div>

            {isSubmitting && (
              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] text-indigo-300 font-semibold mb-1">
                  <span>Uploading to Whisper AI pipeline...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-black/40 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <label className="mt-6 flex cursor-pointer flex-col items-center justify-center rounded-[2rem] border-2 border-dashed border-white/15 bg-slate-900/40 p-8 transition hover:border-indigo-500/40 hover:bg-slate-900/70">
            <CloudUpload className="size-10 text-indigo-400 animate-bounce" />
            <span className="mt-3 text-xs font-bold text-white">
              Choose an audio or video file
            </span>
            <span className="mt-0.5 font-mono text-[10px] text-slate-500">
              MP3, MP4, WAV, M4A or MOV &bull; Up to {MAX_UPLOAD_MB} MB
            </span>
            <input
              type="file"
              accept=".mp3,.wav,.m4a,.mp4,.mov,audio/*,video/*"
              className="sr-only"
              onChange={handleFileSelect}
            />
          </label>
        )}
      </div>
    ),
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center bg-[#080c14] p-2 sm:p-6 overflow-hidden">
      {/* Ambient lighting auras */}
      <div className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-indigo-600/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 h-96 w-96 rounded-full bg-violet-600/15 blur-[120px]" />

      <div className="relative z-10 w-full max-w-xl rounded-[2.5rem] border border-white/[0.08] bg-slate-950/70 p-4 shadow-2xl backdrop-blur-2xl sm:p-10">
        <div className="mb-8 flex gap-1.5">
          {[1, 2, 3, 4, 5].map((item) => (
            <span
              key={item}
              className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                item <= step ? "bg-gradient-to-r from-indigo-500 to-cyan-400" : "bg-white/10"
              }`}
            />
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2 }}
          >
            {screens[step]}
          </motion.div>
        </AnimatePresence>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-5">
          <button
            type="button"
            onClick={() => step > 1 && setStep((current) => current - 1)}
            disabled={isSubmitting}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition disabled:opacity-50 cursor-pointer ${
              step === 1 ? "invisible" : ""
            }`}
          >
            <ArrowLeft className="size-3.5" />
            <span>Back</span>
          </button>

          <div className="ml-auto flex flex-wrap justify-end gap-1.5 sm:gap-2.5">
            {(step === 4 || step === 5) && (
              <button
                type="button"
                onClick={() => finishOnboarding(false)}
                disabled={isSubmitting}
                className="min-h-11 px-2 text-xs font-semibold text-slate-400 hover:text-white transition cursor-pointer disabled:opacity-50 sm:px-3"
              >
                Skip for now
              </button>
            )}
            <button
              type="button"
              onClick={next}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:shadow-indigo-600/40 active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Configuring workspace...</span>
                </>
              ) : step === 5 ? (
                <>
                  <span>{selectedFile ? "Upload & Finish" : "Finish Setup"}</span>
                  <CheckCircle2 className="size-3.5" />
                </>
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
