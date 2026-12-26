import { useEffect, useRef, useState } from "react";
import TransmissionLine from "./TransmissionLine";

// The skyline and its motion illustrate the research themes.
function Turbine({ x, y, scale, angle }: { x: number; y: number; scale: number; angle: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path fill="currentColor" d="M-4 1 -1.5 -142H1.5L4 1Z"/>
    <path fill="var(--sea-light)" d="M-4 1 -1.5 -142H0L-1 1Z"/>
    <path fill="var(--buoy)" d="M-7 1v-14H7V1Z"/>
    <g transform="translate(0 -142)">
      <g className="rotor" style={{ animationDuration: (23 - scale*8 + x%5) + "s" }}>
        {[0,120,240].map(a => <path key={a} transform={`rotate(${a+angle})`} fill="currentColor" d="M-1 0Q-2 -7 -5 -15Q-5 -39 1 -102Q5 -64 2 -21L1 0Z"/>)}
      </g>
    </g>
    <circle cy="-142" r="5" fill="currentColor" stroke="var(--sea-light)" strokeWidth="1.5"/>
    <path d="M-26 3H24M-9 7H14" stroke="currentColor" strokeWidth="2"/>
  </g>;
}

function BridgeTower({ x, y, scale }: { x: number; y: number; scale: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path fill="currentColor" d="M-55 386H55V405H-55zM-48 381H48V389H-48z"/>
    <path d="M-55 387H55M-44 382H46" stroke="var(--steel)" strokeWidth="3"/>
    {[-31,31].map(dx => <g key={dx} transform={`translate(${dx} 0)`}>
      <path d="M-7 0H7L13 384H-13Z" fill="currentColor"/>
      <path d="M-7 0H-2L-4 384H-13Z" fill="var(--steel)"/>
      <path d="M-9 0H9V10H-9Z" fill="currentColor"/>
      <path d="M-3 0V-8" stroke="currentColor" strokeWidth="2"/>
      <circle cx="-3" cy="-8" r="3" fill="var(--buoy)"/>
    </g>)}
    {[34,130,230,334].map(d => <g key={d} transform={`translate(0 ${d})`}>
      <path d="M-26 0H26V24L15 14H-15L-26 24Z" fill="currentColor"/>
      <path d="M-26 1H26" stroke="var(--steel)" strokeWidth="4"/>
    </g>)}
  </g>;
}

function Cable({ far }: { far: boolean }) {
  const a = far ? 373 : 401, b = far ? 664 : 726;
  return <g stroke="currentColor" fill="none" strokeWidth={far ? 2 : 3.5}>
    <path d={`M130 398Q260 337 ${a} 253 Q${(a+b)/2} 433 ${b} 86 Q${b+145} 214 999 196`}/>
    {Array.from({length:26}, (_,i) => {
      const t=(i+1)/27;
      const x=a+(b-a)*t, y=253*(1-t)**2+866*(1-t)*t+86*t*t;
      return <path key={i} d={`M${x} ${y}V${418-x*.126}`} strokeWidth={.75 + t*.75}/>;
    })}
    {Array.from({length:15}, (_,i) => {
      const t=(i+1)/16;
      const x=b+290*t*(1-t)+(999-b)*t*t, y=86*(1-t)**2+428*(1-t)*t+196*t*t;
      return <path key={i} d={`M${x} ${y}V${418-x*.126}`} strokeWidth="1.65"/>;
    })}
    {Array.from({length:21}, (_,i) => {
      const t=(i+1)/22;
      const x=130+260*t*(1-t)+(a-130)*t*t, y=398*(1-t)**2+674*(1-t)*t+253*t*t;
      return <path key={i} d={`M${x} ${y}V${418-x*.126}`} strokeWidth=".9"/>;
    })}
  </g>;
}

function WindTrails() {
  return <g stroke="url(#gust)" fill="none" strokeLinecap="round">
    {[0, 1, 2, 3].map(i => {
      const d = `M376 ${57+i*9} C545 ${-16+i*13} 662 ${38+i*11} 797 ${48+i*9} S952 ${24+i*12} 1080 ${78+i*11}`;
      return <g key={i}>
        <path d={d} opacity=".28"/>
        <path className="wind-trace" d={d} strokeWidth="1.3" style={{animationDelay: `${-i*2.8}s`}}/>
      </g>;
    })}
  </g>;
}

export default function Coastline() {
  const ref = useRef<HTMLDivElement>(null);
  const [pause, setPause] = useState(false);
  const [inView, setInView] = useState(true);
  useEffect(() => {
    if (!ref.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => setInView(entries[0].isIntersecting));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return <div className="landscape" data-paused={pause || !inView} ref={ref}>
    <svg className="coast" viewBox="0 0 960 575" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="tide" x1="0" y1="0" x2=".14" y2="1">
        <stop stopColor="var(--sea-light)"/><stop offset="1" stopColor="var(--sea)"/>
      </linearGradient>
      <linearGradient id="cable-steel"><stop stopColor="var(--steel)"/><stop offset=".85" stopColor="currentColor"/></linearGradient>
      <linearGradient id="gust">
        <stop stopColor="var(--steel)" stopOpacity="0"/>
        <stop offset=".42" stopColor="var(--steel)" stopOpacity=".66"/>
        <stop offset=".8" stopColor="var(--steel)" stopOpacity=".9"/>
        <stop offset="1" stopColor="var(--steel)" stopOpacity=".4"/>
      </linearGradient>
      <radialGradient id="sunlight">
        <stop stopColor="var(--sun)" stopOpacity=".32"/>
        <stop offset="1" stopColor="var(--sun)" stopOpacity="0"/>
      </radialGradient>
      <linearGradient id="sun-disc" x2=".2" y2="1">
        <stop stopColor="#f7a165"/><stop offset="1" stopColor="#f9c58c"/>
      </linearGradient>
      <pattern id="waves" patternUnits="userSpaceOnUse" width="255" height="40">
        <path stroke="var(--sky)" strokeWidth="2" d="M1 7h45m12 0h21m4 12h93m-49 12h13m4 0h89M217 2h38M0 24h27"/>
        <path stroke="var(--steel)" strokeWidth="1" d="M65 32h21m10 0h24M127 5h57m20 9h33m-39 11h35"/>
      </pattern>
    </defs>
    <g className="setting-sun">
      <circle cx="565" cy="166" r="153" fill="url(#sunlight)" opacity=".54"/>
      <circle className="sun-disc" cx="565" cy="166" r="73" fill="url(#sun-disc)"/>
    </g>
    <WindTrails/>
    <TransmissionLine/>
    <path fill="var(--ridge)" d="M0 372L141 318 166 326 236 290 252 291 289 270 308 271 327 267 345 268 367 275 396 287 420 286 448 272 459 274 471 270 502 286 530 313 588 315 648 308 673 320 728 290 749 293 789 267 805 270 847 239 869 244 920 211 960 219V470H0Z"/>
    <path fill="var(--sea)" opacity=".66" d="M0 396L165 328 209 334 238 311 270 321 337 292 373 308 387 305 443 327 490 317 506 324 543 311 602 345 655 333 691 346 746 322 781 332 818 309 846 311 884 288 960 253V450H0Z"/>
    <path fill="var(--steel)" opacity=".55" d="M0 432L249 414 310 403 377 408 433 390 486 397 564 365 606 376 649 368 726 383 802 351 842 356 893 323 960 302V461H0Z"/>
    <path fill="url(#tide)" d="M0 429H960V575H0Z"/>
    <path className="tide-lines" fill="url(#waves)" opacity=".48" d="M-48 429H1008V575H-48Z"/>
    <ellipse cx="556" cy="466" rx="76" ry="104" fill="url(#sunlight)" opacity=".43"/>
    <path className="sun-ripples" stroke="var(--sun)" strokeWidth="2" fill="none" opacity=".6"
      d="M533 434h47m6 0h6m-61 6h23m7 0h15m-26 6h39m-68 5h19m8 0h29m-58 8h52m7 0h10m-45 7h55m-62 6h18m3 0h19m-68 8h34m8 0h25m-40 9h23m10 0h23m-75 9h37m-12 15h21m8 0h8m-57 12h29m-11 17h19"/>
    <g color="var(--steel)">
      <Turbine x={153} y={438} scale={.72} angle={-42}/>
      <Turbine x={468} y={436} scale={.39} angle={11}/>
      <Turbine x={577} y={438} scale={.48} angle={-24}/>
    </g>
    <g color="var(--bridge-far)"><Cable far/><BridgeTower x={387} y={251} scale={.47}/></g>
    <path fill="url(#cable-steel)" d="M0 418L960 297V325L0 423Z"/>
    <path d="M20 419L960 301M20 422L960 319" fill="none" stroke="var(--sea-light)" strokeWidth="1.5"/>
    <path d="M0 416L960 286M0 414L960 282" fill="none" stroke="currentColor" strokeWidth="1.4"/>
    {Array.from({length:62}, (_,i) => {
      const x=150+5*i+.14*i*i;
      return <path key={i} d={`M${x} ${414-.1375*x}v${5+.012*x}l${5+i*.28} ${.004*x}`} stroke="currentColor" fill="none" strokeWidth={1+i/40}/>;
    })}
    <Cable far={false}/><BridgeTower x={695} y={83} scale={1}/>
    <path d="M603 491h176m-127 6h111m-155 15h85m-29 5h64m-55 12h94m-101 12h51" stroke="var(--steel)" strokeWidth="4" opacity=".7"/>
    <path fill="var(--sky)" d="M0 560L130 551 274 559 462 548 656 566 836 543 960 546V575H0Z" opacity=".35"/>
    <Turbine x={194} y={468} scale={1.15} angle={15}/>
    <g transform="translate(63 -3)" stroke="currentColor" fill="none" strokeWidth="2.4" strokeLinecap="round">
      <path d="M363 125q10 -3 17 6q3 -10 14 -13M399 99q7 -1 12 5q3 -8 10 -9M340 115q6 0 9 4q3 -6 10 -6"/>
    </g>
    </svg>
    <a className="scene-target turbine-target" href="#current" aria-label="Explore current research on wind-sensitive structures">
      <span>Current research ↘</span>
    </a>
    <a className="scene-target bridge-target" href="#selected" aria-label="Explore bridge research">
      <span>Bridge research ↘</span>
    </a>
    <button type="button" className="motion-toggle" onClick={() => setPause(!pause)}
      aria-label={pause ? "Play landscape animation" : "Pause landscape animation"}>
      <svg aria-hidden="true" viewBox="0 0 20 20" width="17" height="17" fill="currentColor">
        <path d={pause ? "M6 3 L17 10 L6 17Z" : "M5 4H8V16H5Z M12 4H15V16H12Z"}/>
      </svg>
    </button>
  </div>;
}
