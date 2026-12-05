"use client";

import { motion } from "framer-motion";
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
  MOTION_EASE,
} from "@/components/motion/MotionPrimitives";

const steps = [
  ["Upload a recording", "Add an MP3, M4A, WAV, MP4, or MOV file up to 100 MB."],
  ["Get a transcript and recap", "MeetMind separates speakers and drafts the key decisions and action items."],
  ["Review the details", "Check the transcript, rename speakers, and correct decisions or action items."],
  ["Share the follow-up", "Post the recap to Slack, copy the checklist, or download an export."],
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 border-y border-border bg-card py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <h2 className="max-w-xl text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
            From recording to follow-up
          </h2>
        </Reveal>

        <div className="relative mt-7 sm:mt-10">
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.85, ease: MOTION_EASE }}
            className="pointer-events-none hidden lg:block absolute inset-x-0 top-0 h-[1px] origin-left bg-gradient-to-r from-indigo-500/70 via-violet-400/60 to-cyan-400/70"
          />

          <StaggerGroup
            as="ol"
            stagger={0.09}
            className="grid list-decimal gap-5 marker:font-semibold marker:text-primary sm:grid-cols-2 lg:grid-cols-4"
          >
            {steps.map(([title, description]) => (
              <StaggerItem
                as="li"
                key={title}
                className="group ml-5 border-t border-border pt-4 pl-1 transition-colors hover:border-indigo-400/50"
              >
                <h3 className="font-semibold transition-colors group-hover:text-primary">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </StaggerItem>
            ))}
          </StaggerGroup>
        </div>
      </div>
    </section>
  );
}
