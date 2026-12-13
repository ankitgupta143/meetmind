"use client";

import { motion } from "framer-motion";

export default function RecordingIllustration() {

  return (
    <motion.svg className="recording-art" viewBox="0 0 500 284" aria-hidden="true"
      initial={"start"} whileInView="finish" viewport={{ once: true, amount: 0.35 }}
      stroke="#173d37" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="250" cy="247" rx="194" ry="14" fill="#c2dbcd" stroke="none" />
      <g transform="rotate(9 344 137)">
        <motion.g variants={{ start: { y: 48, x: -60 }, finish: { y: 0, x: 0 } }}
          transition={{ duration: 0.65, ease: "easeOut" }}>
          <rect x="239" y="29" width="191" height="208" rx="8" fill="#173d37" />
          <rect x="234" y="24" width="191" height="208" rx="8" fill="#fffef7" />
          <path d="M258 53h79" strokeWidth="7" />
          {[82, 125, 168].map((y, i) => (
            <g key={y} transform={`translate(260 ${y})`}>
              <rect width="16" height="16" rx="3" fill="#bdedd8" />
              <path d="M30 4h104M30 16h68" stroke="#839e92" strokeWidth="4" />
              <motion.path d="M3 6l5 6L21 -4" fill="none" stroke="#006958" strokeWidth="4"
                variants={{ start: { pathLength: 0 }, finish: { pathLength: 1 } }}
                transition={{ delay: 0.65 + i * 0.23, duration: 0.3 }} />
            </g>
          ))}
        </motion.g>
      </g>
      <g transform="rotate(-9 153 172)">
        <rect x="41" y="106" width="225" height="140" rx="14" fill="#173d37" />
        <rect x="36" y="99" width="225" height="140" rx="14" fill="#5bc4a9" />
        <rect x="49" y="112" width="199" height="94" rx="8" fill="#fff5d8" />
        <path d="M50 148h197v40H50z" fill="#ffad60" stroke="none" />
        <path d="M70 131h86m12 0h22" />
        <rect x="79" y="148" width="139" height="40" rx="20" fill="#173d37" />
        <path d="M130 168h37" stroke="#92ad9f" strokeWidth="14" />
        {[100, 197].map(x => (
          <g key={x} transform={`translate(${x} 168)`}>
            <circle r="16" fill="#fff5d8" />
            <motion.path d="M-10 0h20M-5 -9L5 9M-5 9L5 -9"
              variants={{ start: { rotate: 0 }, finish: { rotate: 540 } }}
              transition={{ duration: 2.2, ease: "easeInOut" }} />
            <circle r="4" fill="#173d37" />
          </g>
        ))}
        <path d="M80 239l8 -22h122l8 22z" fill="#339b85" />
        <path d="M60 223h1m174 0h1" strokeWidth="6" />
      </g>
      <path d="M72 85L55 71m44 2L92 47m38 21 8 -15" fill="none" strokeWidth="4" />
    </motion.svg>
  );
}
