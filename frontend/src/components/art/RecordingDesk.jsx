const levels = [24, 44, 76, 46, 86, 112, 78, 40, 18, 50, 66, 30, 74, 108, 62, 36, 20, 58, 96, 84, 54, 36, 70, 48, 24];

export default function RecordingDesk() {
  return (
    <svg viewBox="0 0 1536 1024" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <image href="/meeting-tour/recording-desk.webp" width="1536" height="1024" />
      <g fill="#006958">
        {levels.map((height, i) => (
          <rect key={i} className="voice-level" x={461 + i * 32} y={291 - height / 2}
            width="17" height={height} rx="8" style={{ animationDelay: i * -0.21 + "s" }} />
        ))}
      </g>
      <path d="M450 383H1256" stroke="#b2baa0" strokeWidth="5" />
      <g fill="#14483e" fontSize="46" fontWeight="600">
        <text x="454" y="460">Meeting notes</text>
        <text x="918" y="460">Actions</text>
      </g>
      {[342, 276, 316].map((width, i) => (
        <g key={i} transform={`translate(467 ${507 + i * 66})`}>
          <path className="note-line" d={`M0 0h${width}`} stroke="#477769" strokeWidth="20"
            strokeLinecap="round" pathLength="1" style={{ animationDelay: i * 0.65 + "s" }} />
          <rect x="456" y="-19" width="40" height="40" rx="8" stroke="#125246" strokeWidth="6" fill="none" />
          <path d={`M525 0h${width - 96}`} stroke="#477769" strokeWidth="20" strokeLinecap="round" />
          <path className="task-tick" d="M462 -2l13 13 32 -42" pathLength="1" fill="none"
            stroke="#d54a15" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round"
            style={{ animationDelay: 2 + i * 0.65 + "s" }} />
        </g>
      ))}
    </svg>
  );
}
