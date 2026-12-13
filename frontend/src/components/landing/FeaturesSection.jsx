"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Expand, X } from "lucide-react";
import { features } from "./data/features";

const views = [
  ["recap", "Recap", "The launch summary and two takeaways about the customer beta"],
  ["transcript", "Transcript", "Maya and Jordan discussing the launch at 03:12 and 04:28"],
  ["decisions", "Decisions", "Maya owns the decision to start with 20 customers"],
  ["tasks", "Action items", "Launch tasks assigned to Jordan and Maya"],
];

export default function FeaturesSection() {
  const [active, setActive] = useState(0);
  const dialog = useRef(null);

  const [file, label, alt] = views[active];
  const src = `/meeting-tour/${file}.png`;

  return (
    <section id="features">
      <h2>What you get from a recording</h2>
      <div className="tour">
        <div className="tour-controls">
          <h3>Product launch sync</h3>
          <div role="group" aria-label="Explore meeting screenshots">
            {views.map(([id, name], index) => (
              <button key={id} aria-pressed={active === index} onClick={() => setActive(index)}>
                {name}
              </button>
            ))}
          </div>
          <button className="zoom" onClick={() => dialog.current.showModal()}>
            <Expand size={16} /> Enlarge screenshot
          </button>
        </div>
        <motion.div className="screen" key={file} aria-live="polite"
          initial={{ opacity: 0.4, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          transition={{ duration: 0.4, ease: "easeOut" }}>
          <Image src={src} width={800} height={450} unoptimized alt={alt} />
        </motion.div>
        <dialog ref={dialog} aria-label={label + " screenshot"}>
          <button aria-label="Close screenshot" onClick={() => dialog.current.close()}><X /></button>
          <div><Image src={src} width={800} height={450} unoptimized alt={alt} /></div>
        </dialog>
      </div>
      <div className="feature-list">
        {features.map(({ title, description, icon: Icon }, index) => (
          <motion.div key={title} initial={{ y: 16, opacity: 0.35 }}
            whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }}
            transition={{ duration: 0.4, delay: (index % 3) * 0.07 }}>
            <Icon size={20} aria-hidden />
            <h3>{title}</h3>
            <p>{description}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
