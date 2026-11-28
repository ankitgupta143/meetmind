"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { faq } from "./data/faq";
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
  MOTION_EASE,
  SPRING_SNAPPY,
} from "@/components/motion/MotionPrimitives";

export default function FAQSection() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="relative mx-auto max-w-4xl px-6 py-24 sm:py-32">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[300px] w-3/4 max-w-2xl bg-indigo-600/10 blur-[130px]" />

      <Reveal className="relative text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-primary bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full inline-block">
          Frequently asked questions
        </p>
        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
          Everything you need to{" "}
          <span className="text-primary">
            know
          </span>
          .
        </h2>
      </Reveal>

      <StaggerGroup stagger={0.05} className="relative mt-12 space-y-4">
        {faq.map((item, index) => {
          const isOpen = open === index;
          return (
            <StaggerItem
              key={item.question}
              className={`overflow-hidden rounded-2xl border transition-colors duration-300 backdrop-blur-xl ${
                isOpen
                  ? "border-indigo-500/40 bg-slate-900/80 shadow-lg shadow-indigo-600/10"
                  : "border-white/[0.08] bg-slate-900/40 hover:border-white/20 hover:bg-slate-900/60"
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-answer-${index}`}
                onClick={() => setOpen(isOpen ? -1 : index)}
                className="flex w-full items-center justify-between p-5 sm:p-6 text-left font-semibold text-sm sm:text-base text-foreground"
              >
                <span>{item.question}</span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={SPRING_SNAPPY}
                  className="shrink-0 ml-3 inline-flex"
                >
                  <ChevronDown
                    className={`size-5 transition-colors duration-200 ${
                      isOpen ? "text-cyan-300" : "text-muted-foreground"
                    }`}
                  />
                </motion.span>
              </button>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`faq-answer-${index}`}
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: MOTION_EASE }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 sm:px-6 pb-6 pt-3 text-xs sm:text-sm leading-relaxed text-muted-foreground border-t border-white/[0.04]">
                      {item.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </StaggerItem>
          );
        })}
      </StaggerGroup>
    </section>
  );
}
