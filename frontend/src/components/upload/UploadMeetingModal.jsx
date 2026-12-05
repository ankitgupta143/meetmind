"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useUploadModal } from "@/context/UploadModalContext";
import { UPLOAD_STEPS } from "@/constants/upload";
import UploadDropzone from "./UploadDropzone";
import UploadProgress from "./UploadProgress";
import AIProcessing from "./AIProcessing";
import UploadSuccess from "./UploadSuccess";
import { MOTION_EASE } from "@/components/motion/MotionPrimitives";

export default function UploadMeetingModal() {
  const { open, setOpen } = useUploadModal();

  return (
    <Dialog.Root open={open} onOpenChange={setOpen} disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Backdrop className="motion-dialog-backdrop fixed inset-0 z-50 bg-black/65 backdrop-blur-sm" />
        <Dialog.Popup className="motion-dialog-popup responsive-dialog fixed left-1/2 top-1/2 z-50 w-[calc(100%-1.5rem)] max-w-3xl -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card shadow-2xl">
          <Dialog.Title className="sr-only">Upload meeting</Dialog.Title>
          <Dialog.Close aria-label="Close upload" className="sticky top-0 z-20 ml-auto flex size-11 items-center justify-center rounded-lg bg-card text-muted-foreground hover:text-foreground">
            <X size={18} />
          </Dialog.Close>
          {open && <UploadMeetingSteps onClose={() => setOpen(false)} />}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function UploadMeetingSteps({ onClose }) {
  const [step, setStep] = useState(UPLOAD_STEPS.IDLE);
  const [selectedFile, setSelectedFile] = useState(null);
  const [meeting, setMeeting] = useState(null);

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 10, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.99 }}
        transition={{ duration: 0.22, ease: MOTION_EASE }}
      >
        {step === UPLOAD_STEPS.IDLE && <UploadDropzone setStep={setStep} setSelectedFile={setSelectedFile} />}
        {step === UPLOAD_STEPS.UPLOADING && <UploadProgress file={selectedFile} setStep={setStep} setMeeting={setMeeting} />}
        {step === UPLOAD_STEPS.PROCESSING && <AIProcessing meeting={meeting} setStep={setStep} />}
        {step === UPLOAD_STEPS.SUCCESS && <UploadSuccess meeting={meeting} onClose={onClose} />}
      </motion.div>
    </AnimatePresence>
  );
}
