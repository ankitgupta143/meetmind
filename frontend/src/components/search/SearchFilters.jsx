"use client";

import { motion } from "framer-motion";
import { SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

const filters = [
  { label: "All", value: "all" },
  { label: "Meetings", value: "meeting" },
  { label: "Transcripts", value: "transcript" },
  { label: "Action Items", value: "action" },
  { label: "Decisions", value: "decision" },
  { label: "Speakers", value: "speaker" },
];

export default function SearchFilters({
  active,
  onChange,
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => {
        const isSelected = active === filter.value;
        return (
          <button
            key={filter.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(filter.value)}
            className={`motion-press relative min-h-11 rounded-xl px-3 py-2 sm:min-h-0 sm:px-4 text-xs font-semibold capitalize transition-colors cursor-pointer ${
              isSelected
                ? "text-primary"
                : "border border-border bg-surface-raised text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            }`}
          >
            {isSelected && (
              <motion.span
                layoutId="searchFilterActivePill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-xl border border-primary/40 bg-primary/15"
              />
            )}
            <span className="relative z-10">{filter.label}</span>
          </button>
        );
      })}
    </div>
  );
}
