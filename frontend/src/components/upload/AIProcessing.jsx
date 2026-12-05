"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BrainCircuit,
  CheckCircle2,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";
import { SPRING_BOUNCY, MOTION_EASE } from "@/components/motion/MotionPrimitives";

import api from "@/lib/api";
import { UPLOAD_STEPS } from "@/constants/upload";

const STEPS = [
  ["transcription", "Transcribe the recording"],
  ["speakers", "Identify speaker changes"],
  ["insights", "Generate the recap and action items"],
];

export default function AIProcessing({
  meeting,
  setStep,
}) {
  const [currentStep, setCurrentStep] = useState(-1);
  const [retrying, setRetrying] = useState(false);
  const [pollVersion, setPollVersion] = useState(0);
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!meeting?._id) {
      queueMicrotask(() => {
        setError("Meeting information is missing.");
      });
      return;
    }

    let cancelled = false;
    let timer;

    const checkProcessingStatus = async () => {
      try {
        const response = await api.get(
          `/meetings/${meeting._id}`
        );

        const currentMeeting =
          response.data?.data?.meeting;

        if (!currentMeeting) {
          throw new Error(
            "Meeting information could not be loaded."
          );
        }

        if (cancelled) return;

        const status =
          currentMeeting.processingStatus;

        if (status === "failed") {
          setFailed(true);
          setError(
            currentMeeting.processingError ||
              "Meeting processing failed."
          );
          return;
        }

        if (status === "completed") {
          setCurrentStep(STEPS.length);

          timer = setTimeout(() => {
            if (!cancelled) {
              setStep(UPLOAD_STEPS.SUCCESS);
            }
          }, 700);

          return;
        }

        const stageIndex = STEPS.findIndex(
          ([stage]) => stage === currentMeeting.processingStage
        );
        setCurrentStep(
          status === "processing" || (status === "pending" && stageIndex >= 0)
            ? stageIndex
            : -1
        );

        timer = setTimeout(
          checkProcessingStatus,
          2000
        );
      } catch (error) {
        if (cancelled) return;
        console.error(
          "Failed to check meeting processing status:",
          error
        );
        timer = setTimeout(
          checkProcessingStatus,
          3000
        );
      }
    };

    checkProcessingStatus();

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [meeting, pollVersion, setStep]);

  async function retryProcessing() {
    setRetrying(true);
    try {
      await api.post(`/meetings/${meeting._id}/retry-processing`);
      setError("");
      setFailed(false);
      setCurrentStep(-1);
      setPollVersion((version) => version + 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not retry processing.");
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className="p-6 sm:p-10">
      <div className="text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-600/30">
          {error ? (
            <AlertCircle size={28} className="text-rose-300" />
          ) : (
            <BrainCircuit size={28} className="animate-pulse text-cyan-200" />
          )}
        </div>

        <h2 className="mt-5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          {error ? "Processing Failed" : (currentStep < 0 ? "Recording queued" : "Processing recording")}
        </h2>

        <p className="mt-1 text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
          {error
            ? error
            : "You can close this window and check the meeting again from your meeting list."}
        </p>
      </div>

      {!error && (
        <div className="mt-8 space-y-3">
          {STEPS.map(([stage, item], index) => {
            const completed = index < currentStep;
            const active = index === currentStep;

            return (
              <div
                key={stage}
                className={`rounded-2xl border p-4 transition-all duration-300 ${
                  completed
                    ? "border-emerald-500/30 bg-emerald-500/[0.04]"
                    : active
                    ? "border-indigo-500/40 bg-slate-900/80 shadow-md shadow-indigo-500/10"
                    : "border-white/[0.04] bg-slate-900/20 opacity-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">
                    {item}
                  </span>

                  {completed && (
                    <motion.span
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={SPRING_BOUNCY}
                      className="inline-flex"
                    >
                      <CheckCircle2
                        className="text-emerald-400"
                        size={18}
                      />
                    </motion.span>
                  )}

                  {active && (
                    <LoaderCircle
                      className="animate-spin text-indigo-400"
                      size={18}
                    />
                  )}
                </div>

                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <motion.div
                    initial={{ width: "0%" }}
                    animate={{ width: completed ? "100%" : active ? "72%" : "0%" }}
                    transition={{ duration: 0.65, ease: MOTION_EASE }}
                    className={`h-full rounded-full ${
                      completed
                        ? "bg-emerald-400"
                        : active
                        ? "animate-pulse bg-indigo-500"
                        : ""
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <div className="mt-6 flex justify-end">
          <button
            onClick={failed ? retryProcessing : () => setStep(UPLOAD_STEPS.IDLE)}
            disabled={retrying}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            {retrying ? "Queueing..." : failed ? "Retry processing" : "Upload another recording"}
          </button>
        </div>
      )}
    </div>
  );
}