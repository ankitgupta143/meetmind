"use client";

import Image from "next/image";
import { useState } from "react";

const excerpts = [
  ["03:12", "Maya", "Let’s invite 20 existing customers before we open the beta to everyone."],
  ["04:28", "Jordan", "I’ll send the revised launch plan by Friday."],
];

function Waveform() {
  return (
    <svg viewBox="0 0 480 68" width="100%" aria-hidden="true">
      {Array.from({ length: 120 }, (_, i) => {
        const envelope = Math.abs(Math.sin(i * 0.13) * Math.cos(i * 0.051));
        const height = 1 + Math.round(envelope * (15 + 16 * Math.abs(Math.sin(i * 7))));
        return <path key={i} d={`M${2 + i * 4} ${34 - height}v${2 * height}`}
          style={{ animationDelay: `${i * 8}ms` }}
          stroke={i < 80 ? "var(--accent-ink)" : "#c7d4cf"} strokeWidth="2.5" strokeLinecap="round" />;
      })}
      <path d="M320 0v68" stroke="currentColor" />
    </svg>
  );
}

export default function ProductPreview() {
  const [view, setView] = useState("Recap");
  return (
    <figure className="sample">
      <figcaption>
        <Image src="/meeting-tour/product-launch-sync.webp" width={1440} height={720} priority unoptimized alt="" />
        <div>
          Product launch sync
          <picture>
            <source media="(prefers-reduced-motion: reduce)" srcSet="/meeting-tour/levels.png" />
            <Image src="/meeting-tour/levels.gif" width={120} height={40} unoptimized alt="" />
          </picture>
        </div>
      </figcaption>

      <Waveform key={"wave-" + view} />
      <div className="times"><time>00:00</time><time>04:28</time><time>06:42</time></div>
      <div role="group" aria-label="Meeting preview">
        {["Recap", "Transcript", "Action items"].map(name => (
          <button key={name} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>
        ))}
      </div>
      <div className="notes" key={view} aria-live="polite">
        {view === "Recap" && <>
          <p><strong>Decision</strong>Start the beta with 20 existing customers before a wider launch.</p>
          <p><strong>Follow-up</strong>Jordan will send the revised launch plan <mark>by Friday</mark>.</p>
        </>}
        {view === "Transcript" && excerpts.map(([stamp, speaker, words]) => (
          <p key={stamp}><strong><time>{stamp}</time> {speaker}</strong>{words}</p>
        ))}
        {view === "Action items" && (
          <p><strong>Send the revised launch plan</strong>Jordan Lee · Due Friday</p>
        )}
      </div>
    </figure>
  );
}
