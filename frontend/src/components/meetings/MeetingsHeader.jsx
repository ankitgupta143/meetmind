"use client";
import PageHeading from "@/components/layout/PageHeading";

import { Upload } from "lucide-react";
import { useUploadModal } from "@/context/UploadModalContext";

export default function MeetingsHeader() {
  const { setOpen } = useUploadModal();

  return (
    <>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <PageHeading title="Meetings" art="meetings">Find a recording, read the recap or pick up a follow-up.</PageHeading>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-indigo-200 active:scale-[0.98]"
          >
            <Upload size={16} className="transition-transform group-hover:scale-110" />
            <span>Upload meeting</span>
          </button>
        </div>
      </div>

    </>
  );
}
