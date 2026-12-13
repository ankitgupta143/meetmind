"use client";

import { useRef, useState } from "react";
import { useInView } from "framer-motion";
import { Pause, Play } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Scene({ children, name }) {
  const ref = useRef(null);
  const visible = useInView(ref);
  const { user } = useAuth();
  const [paused, setPaused] = useState(false);
  const enabled = user?.settings?.appearance?.animations !== false;

  return (
    <div className={`scene ${name}`} ref={ref} data-paused={!visible || paused || !enabled}>
      {children}
      {enabled && (
        <button type="button" aria-label={paused ? "Play illustration" : "Pause illustration"}
          onClick={() => setPaused(!paused)}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      )}
    </div>
  );
}
