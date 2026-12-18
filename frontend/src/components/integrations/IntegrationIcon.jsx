export default function IntegrationIcon({ provider, className = "" }) {
  const marks = {
    slack: <>
      <rect x="2" y="9" width="12" height="5" rx="2.5" fill="#36c5f0" />
      <rect x="9" y="2" width="5" height="5" rx="2.5" fill="#36c5f0" />
      <rect x="18" y="2" width="5" height="12" rx="2.5" fill="#2eb67d" />
      <rect x="25" y="9" width="5" height="5" rx="2.5" fill="#2eb67d" />
      <rect x="18" y="18" width="12" height="5" rx="2.5" fill="#ecb22e" />
      <rect x="18" y="25" width="5" height="5" rx="2.5" fill="#ecb22e" />
      <rect x="9" y="18" width="5" height="12" rx="2.5" fill="#e01e5a" />
      <rect x="2" y="18" width="5" height="5" rx="2.5" fill="#e01e5a" />
    </>,
    "google-meet": <>
      <path fill="#00832d" d="M4 7h18v18H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
      <path fill="#34a853" d="M2 19h20v6H4a2 2 0 0 1-2-2Z" />
      <path fill="#4285f4" d="m22 12 8-6v20l-8-6Z" />
      <path fill="#ea4335" d="M16 7h6v6Z" />
      <path fill="#fbbc04" d="M16 25h6v-6Z" />
      <path fill="#fff" d="M8 12h9v8H8z" />
    </>,
    zoom: <>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#0b5cff" />
      <rect x="6" y="11" width="13" height="10" rx="3" fill="white" />
      <path fill="white" d="m20 14 6-4v12l-6-4Z" />
    </>,
    teams: <>
      <circle cx="22" cy="7" r="4" fill="#5059c9" /><circle cx="13" cy="6" r="4" fill="#7b83eb" />
      <rect x="10" y="12" width="19" height="14" rx="5" fill="#5059c9" />
      <rect x="2" y="10" width="16" height="16" rx="3" fill="#6264a7" />
      <path d="M6 15h8m-4 0v8" stroke="white" strokeWidth="2.5" />
    </>,
    notion: <>
      <path d="m5 5 19-2 5 4v20L9 29l-5-4V7Z" fill="white" stroke="#171717" strokeWidth="2" strokeLinejoin="round" />
      <path d="M5 7 10 10 28 8M10 10v18M14 23V13l10 11V12" fill="none" stroke="#171717" strokeWidth="2.4" strokeLinejoin="round" />
    </>,
    "google-calendar": <>
      <rect x="3" y="3" width="26" height="26" rx="3" fill="#4285f4" />
      <path fill="#fff" d="M8 9h16v15H8z" />
      <path fill="#34a853" d="M8 24h16v5H8z" /><path fill="#fbbc04" d="M24 9h5v15h-5z" />
      <path fill="#ea4335" d="m24 24 5 0-5 5Z" />
      <text x="16" y="20.5" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4285f4">31</text>
    </>,
  };
  return <svg viewBox="0 0 32 32" className={className} aria-hidden="true">{marks[provider]}</svg>;
}
