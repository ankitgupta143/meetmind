const ink = "#103b33";
const paper = "#fff0c8";
const orange = "#f86632";
const jade = "#56be9d";
const gold = "#ffc354";

function Calendar() {
  return <>
    <rect x="15" y="20" width="70" height="65" rx="6" fill={paper} />
    <path d="M15 38V25Q15 20 21 20H79Q85 20 85 25V38Z" fill={orange} />
    <path d="M31 13V27M69 13V27" strokeWidth="5" />
    {[29,49,69].map(x => <path key={x} d={`M${x} 51h4m-4 17h4`} strokeWidth="6" />)}
    <circle className="date-ring" cx="51" cy="68" r="10" stroke="#d84719" fill="none" />
  </>;
}

function Folder() {
  return <>
    <path d="M12 79V22H41L50 31H87V79Z" fill={orange} />
    <g className="letter">
      <path d="M24 68V27H74V68Z" fill={paper} />
      <path d="M35 36H63M35 43H54" />
    </g>
    <path d="M12 79L19 49H94L87 79Z" fill={gold} />
  </>;
}

function Binoculars() {
  return <>
    <path d="M10 57L23 24H40L46 42H54L60 24H77L90 57Z" fill={jade} />
    {[29,71].map(x => <g key={x}>
      <circle cx={x} cy="61" r="20" fill={ink} />
      <circle cx={x} cy="61" r="14" fill={paper} />
      <circle className="lens" cx={x-2} cy="62" r="6" fill={ink} />
    </g>)}
  </>;
}

function Plugs() {
  return <>
    <g transform="rotate(-36 50 50)">
      <g className="connect">
        <path d="M-20 50H26M38 44H56M38 56H56" strokeWidth="5" />
        <rect x="17" y="35" width="23" height="30" rx="5" fill={orange} />
      </g>
      <path d="M75 50H120" strokeWidth="5" />
      <rect x="56" y="35" width="23" height="30" rx="5" fill={paper} />
    </g>
  </>;
}

function Portrait() {
  return <>
    <rect x="19" y="17" width="62" height="70" rx="7" fill={paper} />
    <path d="M40 11H60V24H40Z" fill={gold} />
    <circle className="portrait-head" cx="50" cy="46" r="12" fill={jade} />
    <path d="M29 76Q31 60 50 60T71 76Z" fill={orange} />
  </>;
}

function Mixer() {
  return [26,50,74].map((x,i) => (
    <g key={x}>
      <path d={`M${x} 18V82`} strokeWidth="5" />
      <rect className="fader" x={x-9} y={i===1?52:27} width="18" height="16" rx="4" fill={i===1?orange:paper} />
    </g>
  ));
}

function Conversation() {
  return <>
    <path d="M12 22Q12 14 22 14H67Q76 14 76 22V48Q76 56 67 56H38L20 68V56Q12 56 12 48Z" fill={paper} />
    <path d="M40 55Q40 47 49 47H82Q90 47 90 55V73Q90 80 82 80V91L68 80H49Q40 80 40 73Z" fill={gold} />
    {[30,44,58].map((x,i) => <circle key={x} className="dot" style={{animationDelay: i*.18+"s"}} cx={x} cy="33" r="3" />)}
  </>;
}

function Compass() {
  return <>
    <circle cx="50" cy="50" r="38" fill={paper} />
    <path d="M50 13V19M50 81V87M13 50H19M81 50H87" />
    <g className="needle">
      <path d="M50 22L60 50H40Z" fill={orange} />
      <path d="M50 78L60 50H40Z" fill={jade} />
      <circle cx="50" cy="50" r="4" fill={ink} />
    </g>
  </>;
}

const motifs = {
  meetings: ["#acdaba", Calendar], workspace: [jade, Folder],
  search: [gold, Binoculars], integrations: ["#9ed8c2", Plugs], profile: [orange, Portrait],
  settings: ["#93c6aa", Mixer], assistant: [jade, Conversation], onboarding: [gold, Compass],
};

export default function Emblem({ name, className = "" }) {
  const [background, Motif] = motifs[name];
  return (
    <svg className={`emblem ${className}`} style={{background}} viewBox="0 0 100 100"
      aria-hidden="true" stroke={ink} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      <Motif />
    </svg>
  );
}
