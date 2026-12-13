"use client";

import { useRef, useState } from "react";
import { useInView } from "framer-motion";
import { RotateCcw } from "lucide-react";

export default function MeetingDemo({ children, label }) {
  const ref = useRef(null);
  const visible = useInView(ref, { once: true, amount: 0.5 });
  const [run, setRun] = useState(0);
  return (
    <div className="demo" ref={ref}>
      <div className="demo-bar">
        <span>{label}</span>
        <button onClick={() => setRun(run + 1)} aria-label={"Replay " + label}>
          <RotateCcw size={16} /> Replay
        </button>
      </div>
      <div className="demo-scenes" key={run} data-playing={visible || run > 0}>
        {children}
      </div>
    </div>
  );
}
