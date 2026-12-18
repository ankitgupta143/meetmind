"use client";

import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import TemplateModal from "../modals/TemplateModal";

export default function TemplateCard({ template, Icon }) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="group flex w-full flex-col justify-between rounded-xl border bg-background p-5 text-left transition-colors hover:bg-accent"
      >
        <div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-accent text-primary">
            <Icon size={20} />
          </div>
          <h3 className="mt-4 text-base font-semibold">
            {template.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {template.description}
          </p>
        </div>
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
          <Sparkles size={15} />
          <span>Preview template</span>
          <ArrowRight
            size={14}
            className="transition group-hover:translate-x-1"
          />
        </span>
      </button>

      <TemplateModal
        key={template?.title}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        template={template}
        Icon={Icon}
      />
    </>
  );
}
