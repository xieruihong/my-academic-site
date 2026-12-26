// The line follows a ridge behind the bridge. Distances are SVG viewBox units.
const near = { x: 318, y: 88, scale: 1 };
const far = { x: 453, y: 161, scale: .6 };
const arms = [
  { y: 27, width: 34 },
  { y: 53, width: 46 },
  { y: 79, width: 40 },
];
const stringLength = 11;
const sides = [-1, 1];

function Pylon({ x, y, scale }: typeof near) {
  return <g className="pylon" transform={`translate(${x} ${y}) scale(${scale})`}
    stroke="currentColor" fill="none" strokeLinejoin="round">
    <path strokeWidth="3.6" d="M-29 193L-10 103L-6 32L0 0L6 32L10 103L29 193"/>
    <path strokeWidth="2.3" d="M-19 193L-6 103L-5 54M19 193L6 103L5 54M-10 103H10M-15 128H15M-21 157H21"/>
    <path strokeWidth="1.85" d="M-4 18L6 33L-7 50L8 68L-9 85L10 103L-15 128L21 157L-26 188M4 18L-6 33L7 50L-8 68L9 85L-10 103L15 128L-21 157L26 188"/>
    {arms.map(arm => <g key={arm.y} transform={`translate(0 ${arm.y})`}>
      <path strokeWidth="3" d={`M-${arm.width} 0H${arm.width}L7 -11H-7Z`}/>
      {sides.map(side => <g key={side} transform={`scale(${side} 1)`}>
        <path strokeWidth="1.7" d={`M8 -10L17 0L24 -6L${arm.width-6} 0`}/>
        <g transform={`translate(${arm.width-4} 0)`}>
          <path strokeWidth="2.2" d={`M0 0V${stringLength}`}/>
          <path strokeWidth="4.6" strokeDasharray="1.45 1.65" d="M0 2V10"/>
          <circle cy={stringLength} r="1.65" fill="currentColor" stroke="none"/>
        </g>
      </g>)}
    </g>)}
    <circle r="2.8" fill="var(--buoy)" stroke="none"/>
  </g>;
}

type Point = { x: number; y: number };

// Shear a level parabola onto the chord. Scaling only its sag leaves the two
// suspension points exactly fixed, even where the two towers differ in height.
function Span({ from, to, sag, delay }: { from: Point; to: Point; sag: number; delay: number }) {
  const dx = to.x - from.x;
  const slope = (to.y - from.y) / dx;
  return <g transform={`matrix(1 ${slope} 0 1 ${from.x} ${from.y})`}>
    <path className="conductor" style={{ animationDelay: `${delay}s` }} d={`M0 0Q${dx/2} ${2*sag} ${dx} 0`}/>
  </g>;
}

// One shield wire and a three-phase circuit on either side. The line continues
// off the left edge and recedes into the valley beyond the smaller tower.
const wires = [
  { x: 0, y: 0, start: 14, sag: 32 },
  ...arms.flatMap((arm, i) => sides.map(side => ({
    x: side * (arm.width - 4),
    y: arm.y + stringLength,
    start: 20 + 28*i + (side > 0 ? 18 : 0),
    sag: 26 - i + (side > 0 ? 10 : 0),
  }))),
];

export default function TransmissionLine() {
  return <g className="power-line">
    <defs>
      <linearGradient id="valley-haze" gradientUnits="userSpaceOnUse" x1="435" x2="588">
        <stop stopColor="currentColor" stopOpacity=".57"/>
        <stop offset="1" stopColor="currentColor" stopOpacity="0"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke="currentColor">
      {wires.map(({ x, y, start, sag }, i) => {
        const a = { x: near.x + near.scale*x, y: near.y + near.scale*y };
        const b = { x: far.x + far.scale*x, y: far.y + far.scale*y };
        return <g key={i} strokeWidth={x === 0 ? 1.25 : 1.55} opacity={x < 0 ? .56 : .88}>
          <Span from={{ x: 0, y: start }} to={a} sag={sag} delay={-i*.21}/>
          <g opacity=".76">
            <Span from={a} to={b} sag={7} delay={-3-i*.17}/>
          </g>
          <path stroke="url(#valley-haze)" d={`M${b.x} ${b.y} q58 86 165 155`}/>
        </g>;
      })}
    </g>
    <g opacity=".68"><Pylon {...far}/></g>
    <Pylon {...near}/>
  </g>;
}
