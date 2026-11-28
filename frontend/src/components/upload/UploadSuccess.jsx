"use client";

import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function UploadSuccess({ meeting, onClose }) {
  const router = useRouter();
  const meetingId = meeting?._id || meeting?.id;

  function openMeeting() {
    onClose();
    router.push(`/meetings/${meetingId}`);
  }

  return (
    <div className="p-6 sm:p-10">
      <div className="text-center">
        <CheckCircle2 size={40} className="motion-confirm mx-auto text-emerald-400" />
        <h2 className="mt-4 text-2xl font-semibold text-white">Meeting recap ready</h2>
        <p className="mt-2 text-sm text-slate-400">
          Review the transcript, decisions, and action items before sharing.
        </p>
      </div>
      <div className="mt-8 flex justify-end">
        <button
          type="button"
          onClick={openMeeting}
          disabled={!meetingId}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          Open meeting <ArrowRight size={16} />
        </button>
      </div>
    </div>
  );
}
