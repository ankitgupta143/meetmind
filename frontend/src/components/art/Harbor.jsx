function Gull({ x, y, scale }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path className="wings" d="M-20 -6Q-6 -7 0 2Q6 -7 20 -6" fill="none" stroke="#103b33" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

export default function Harbor() {
  return (
    <svg viewBox="0 0 500 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="500" height="500" fill="#9bdbc1" />
      <circle cx="306" cy="213" r="107" fill="#ffad4a" />
      <g className="clouds" fill="#fff1cd">
        <path d="M-60 127Q-29 91 12 104C35 40 116 53 128 108Q160 99 186 127Z" />
        <path d="M342 154Q355 136 380 138C387 94 448 83 471 123Q510 114 547 154Z" />
      </g>
      <g className="flock">
        <Gull x={205} y={165} scale={0.93} />
        <Gull x={250} y={138} scale={0.68} />
        <Gull x={271} y={183} scale={0.55} />
      </g>
      <path d="M0 286L106 218L245 290L409 227L500 248V360H0Z" fill="#519e85" />
      <path d="M0 263L87 251L206 306L396 281L500 213V326H0Z" fill="#277562" />
      <path d="M0 302H500V500H0Z" fill="#158174" />
      <path d="M238 305H374L322 315L404 320L232 326L338 333L214 341L422 346L267 351L332 357L217 365L341 373L279 378" fill="#f7c572" />
      <g className="ripples" stroke="#91d7b7" strokeWidth="4" strokeLinecap="round">
        <path d="M140 320h63m173 13h96m-255 14h38m131 14h36M170 378h45m201 7h62M310 406h46m-77 26h110" />
      </g>
      <g className="sailing">
        <g className="hull">
          <path d="M319 342L355 266V342Z" fill="#fff6da" />
          <path d="M360 282L392 342H360Z" fill="#ff642d" />
          <path d="M307 348H400L382 362H324Z" fill="#103b33" />
          <path d="M307 368H397" stroke="#eef2cf" strokeWidth="3" />
        </g>
      </g>
      <path d="M72 321L92 194H132L152 321Z" fill="#fff2cb" />
      <path d="M84 245L89 214H135L140 245ZM75 303L80 270H144L149 303Z" fill="#ed5225" />
      <path d="M122 194L128 318H151L132 194Z" fill="#163d3433" />
      <path d="M78 191H146V201H78ZM89 187V158L112 139L135 158V187Z" fill="#113a31" />
      <path d="M98 165H126V186H98Z" fill="#ffba44" />
      <circle className="beacon" cx="112" cy="175" r="9" fill="#fffde5" />
      <path d="M0 292L64 277L99 307L161 300L196 330L262 350L270 375L302 396L222 408L151 500H0Z" fill="#0d453a" />
      <path d="M0 319L67 298L127 334L170 316L232 359L153 347L76 365L0 354Z" fill="#3c9773" />
      <path d="M0 349L97 396L227 380L287 417L500 449V500H0Z" fill="#09382e" />
      {[22,57,97,144,175,211,427,466,489].map((x,i) => (
        <g key={x} transform={`translate(${x} ${452+(i%4)*11}) rotate(${i%2?16:-14})`}>
          <path d="M0 0V-70" stroke="#82b977" strokeWidth="3" />
          <path d="M0 -18Q-22 -19 -23 -49Q0 -38 0 -18M0 -29Q0 -57 20 -59Q19 -32 0 -29" fill="#75ad72" />
          <circle cy="-70" r={7+i%4} fill={i%2?"#ffc459":"#ff6836"} />
        </g>
      ))}
    </svg>
  );
}
