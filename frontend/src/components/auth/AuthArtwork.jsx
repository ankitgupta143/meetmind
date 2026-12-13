import Image from "next/image";

// Keep each overlay in the same coordinate system as its square illustration.
function Notebook() {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="#fff6d8" strokeWidth="9" className="coffee">
        <path d="M889 106q22 -18 0 -40t0 -40" />
        <path d="M931 124q22 -18 0 -40t0 -40" />
        <path d="M970 98q22 -18 0 -40t0 -40" />
      </g>
      {[[709,378], [720,434], [733,491], [745,547]].map(([x,y], i) => (
        <path key={x} d={`M${x} ${y}l14 10 24 -38`} stroke="#c3400d" strokeWidth="10"
          className="note-check" pathLength="1" style={{animationDelay: i * 0.85 + "s"}} />
      ))}
      <path className="playhead" d="M234 729l17 100" stroke="#ed602b" strokeWidth="7" />
    </g>
  );
}

const overlays = {
  login: <Notebook />,
  recovery: (
    <g stroke="#e44b18" strokeWidth="10" strokeLinecap="round" className="mail-rays">
      <path d="M475 454l-52 -54M621 410V340M773 454l52 -54" />
    </g>
  ),
  reset: (
    <path className="lock-glint" fill="#fffbe3"
      d="M463 415Q466 474 531 483Q472 487 463 551Q456 489 395 483Q458 477 463 415" />
  ),
  verification: (
    <circle className="seal-ring" cx="630" cy="774" r="245" fill="none" stroke="#ffbd44" strokeWidth="12" />
  ),
  callback: (
    <path className="call-link" d="M503 657Q624 593 744 657" pathLength="1"
      stroke="#ff752d" strokeWidth="24" fill="none" strokeLinecap="round" />
  ),
};

export default function AuthArtwork({ name }) {
  return (
    <div className="auth-picture" aria-hidden="true">
      <Image src={`/meeting-tour/${name}.webp`} fill unoptimized priority alt="" />
      <svg viewBox="0 0 1254 1254">{overlays[name]}</svg>
    </div>
  );
}
