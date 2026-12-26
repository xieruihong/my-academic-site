import { useEffect, useRef, useState } from "react";

// The skyline is a site illustration. Rotor motion is decorative, not measured data.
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

function Tower({ x, y, scale }: { x: number; y: number; scale: number }) {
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
      <pattern id="waves" patternUnits="userSpaceOnUse" width="255" height="40">
        <path stroke="var(--sky)" strokeWidth="2" d="M1 7h45m12 0h21m4 12h93m-49 12h13m4 0h89M217 2h38M0 24h27"/>
        <path stroke="var(--steel)" strokeWidth="1" d="M65 32h21m10 0h24M127 5h57m20 9h33m-39 11h35"/>
      </pattern>
    </defs>
    <circle className="setting-sun" cx="533" cy="215" r="78" fill="var(--sun)"/>
    <g stroke="var(--steel)" fill="none" opacity=".29">
      {[0,1,2,3,4,5,6].map(i => <path key={i} d={`M50 ${135+i*12}C330 ${80+i*15} 359 ${310+i*4} 568 ${198+i*5} S777 ${52+i*8} 990 ${100+i*10}`}/>)}
    </g>
    <g className="wind-trace" fill="none" stroke="var(--steel)" strokeWidth="1.3" strokeLinecap="round">
      {[0,3,6].map(i => <path key={i} style={{animationDelay: (-i*1.7)+"s"}} d={`M50 ${135+i*12}C330 ${80+i*15} 359 ${310+i*4} 568 ${198+i*5} S777 ${52+i*8} 990 ${100+i*10}`}/>)}
    </g>
    <path fill="var(--ridge)" d="M0 381L116 325 167 337 200 329 278 354 325 329 349 331 390 308 404 312 440 301 462 310 497 298 589 331 648 313 673 320 728 290 749 293 789 267 805 270 847 239 869 244 920 211 960 219V470H0Z"/>
    <path fill="var(--sea)" opacity=".72" d="M0 396L195 352 241 366 271 364 331 386 407 377 475 341 510 350 542 340 602 364 638 351 670 355 746 322 781 332 818 309 846 311 884 288 960 253V450H0Z"/>
    <path fill="var(--steel)" opacity=".55" d="M0 432L249 414 310 403 377 408 433 390 486 397 564 365 606 376 649 368 726 383 802 351 842 356 893 323 960 302V461H0Z"/>
    <path fill="url(#tide)" d="M0 429H960V575H0Z"/>
    <path className="tide-lines" fill="url(#waves)" opacity=".48" d="M-48 429H1008V575H-48Z"/>
    <g color="var(--steel)">
      <Turbine x={153} y={438} scale={.72} angle={-42}/>
      <Turbine x={309} y={441} scale={.62} angle={-13}/>
      <Turbine x={468} y={436} scale={.39} angle={11}/>
      <Turbine x={577} y={438} scale={.48} angle={-24}/>
    </g>
    <g color="var(--bridge-far)"><Cable far/><Tower x={387} y={251} scale={.47}/></g>
    <path fill="url(#cable-steel)" d="M0 418L960 297V325L0 423Z"/>
    <path d="M20 419L960 301M20 422L960 319" fill="none" stroke="var(--sea-light)" strokeWidth="1.5"/>
    <path d="M0 416L960 286M0 414L960 282" fill="none" stroke="currentColor" strokeWidth="1.4"/>
    {Array.from({length:62}, (_,i) => {
      const x=150+5*i+.14*i*i;
      return <path key={i} d={`M${x} ${414-.1375*x}v${5+.012*x}l${5+i*.28} ${.004*x}`} stroke="currentColor" fill="none" strokeWidth={1+i/40}/>;
    })}
    <Cable far={false}/><Tower x={695} y={83} scale={1}/>
    <path d="M603 491h176m-127 6h111m-155 15h85m-29 5h64m-55 12h94m-101 12h51" stroke="var(--steel)" strokeWidth="4" opacity=".7"/>
    <path fill="var(--sky)" d="M0 560L130 551 274 559 462 548 656 566 836 543 960 546V575H0Z" opacity=".35"/>
    <Turbine x={219} y={468} scale={1.15} angle={15}/>
    <g stroke="currentColor" fill="none" strokeWidth="2.4" strokeLinecap="round">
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
