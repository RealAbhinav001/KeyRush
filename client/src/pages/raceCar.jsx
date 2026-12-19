// A single-seater seen from above, driving to the right. The livery colour comes from --livery.
const RaceCar = () => (
  <svg className="kr3-car" viewBox="0 0 124 48" aria-hidden="true" focusable="false">
    <ellipse className="kr3-car-shadow" cx="60" cy="27" rx="58" ry="19" />

    {/* suspension */}
    <path className="kr3-car-arm" d="M26 10 L34 20 M26 38 L34 28 M88 9 L80 21 M88 39 L80 27" />

    {/* tyres: wide at the back, narrower in front */}
    <g className="kr3-car-tyre">
      <rect x="14" y="2" width="23" height="11" rx="3" />
      <rect x="14" y="35" width="23" height="11" rx="3" />
      <rect x="79" y="4" width="18" height="9" rx="3" />
      <rect x="79" y="35" width="18" height="9" rx="3" />
    </g>
    <path className="kr3-car-rim" d="M18 7.5 H33 M18 40.5 H33 M83 8.5 H93 M83 39.5 H93" />

    {/* rear wing */}
    <rect className="kr3-car-dark" x="1" y="9" width="11" height="30" rx="2" />
    <rect className="kr3-car-paint" x="3" y="9" width="4" height="30" rx="1" />

    {/* body: gearbox, sidepods, nose */}
    <path
      className="kr3-car-paint"
      d="M10 20 L32 17 C38 9 46 8 56 9 L68 13 C74 17 80 19 88 20 L112 21.5 Q116 24 112 26.5 L88 28 C80 29 74 31 68 35 L56 39 C46 40 38 39 32 31 L10 28 Z"
    />
    <path
      className="kr3-car-dark"
      d="M40 12.5 L54 12 L58 16 L42 17 Z M40 35.5 L54 36 L58 32 L42 31 Z"
    />
    <path className="kr3-car-stripe" d="M12 24 H50 M76 24 H110" />

    {/* front wing */}
    <path className="kr3-car-dark" d="M106 7 Q115 8 118 13 V35 Q115 40 106 41 L109 24 Z" />
    <path className="kr3-car-paint" d="M112 9 Q118 10 120 14 V34 Q118 38 112 39 L115 24 Z" />

    {/* cockpit, helmet and halo */}
    <ellipse className="kr3-car-dark" cx="64" cy="24" rx="12" ry="6.5" />
    <circle className="kr3-car-helmet" cx="61" cy="24" r="4.6" />
    <path className="kr3-car-visor" d="M63.5 21 Q66 24 63.5 27" />
    <path className="kr3-car-halo" d="M57 18.5 Q72 18 74 24 Q72 30 57 29.5" />
  </svg>
);

export default RaceCar;
