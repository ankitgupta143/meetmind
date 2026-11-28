"use client";

import { motion } from "framer-motion";
import { EXPORT_FORMATS } from "./export.constants";
import { SPRING_SNAPPY } from "@/components/motion/MotionPrimitives";

export default function ExportFormats({ format, onChange }) {
  return (
    <section className="border-b border-white/[0.08] px-6 py-5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Export format</h3>
      <fieldset className="mt-3 space-y-1.5">
        <legend className="sr-only">Export format</legend>
        {EXPORT_FORMATS.map((option) => {
          const isSelected = format === option.value;
          return (
            <label
              className="relative flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors hover:bg-white/[0.05]"
              key={option.value}
            >
              {isSelected && (
                <motion.span
                  layoutId="exportFormatActiveBg"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-xl border border-indigo-500/35 bg-indigo-500/15"
                />
              )}
              <input
                checked={isSelected}
                className="relative z-10 h-4 w-4 accent-indigo-500"
                name="export-format"
                onChange={() => onChange(option.value)}
                type="radio"
                value={option.value}
              />
              <span className="relative z-10 text-xs font-semibold text-slate-200">{option.label}</span>
            </label>
          );
        })}
      </fieldset>
    </section>
  );
}
