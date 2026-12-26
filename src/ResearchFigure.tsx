import { useEffect, useRef, useState } from "react";
import type { Publication } from "./research";

type InlineView = { expanded: boolean; toggle: () => void };

function FigureDetail({ src, caption, close }: { src: string; caption: string; close: () => void }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(1);
  const [ready, setReady] = useState(false);
  const pan = (index: number) => {
    const el = viewport.current;
    if (!el) return;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) * index / 2;
    setPosition(index);
  };
  return <>
    <div className="figure-window" ref={viewport} onScroll={({currentTarget: el}) => {
      const range = el.scrollWidth - el.clientWidth;
      if (range > 0) setPosition(Math.round(2 * el.scrollLeft / range));
    }}>
      <button type="button" onClick={close} aria-label="Return to overview">
        {/* The existing image fixes the scroll range while the high-resolution copy loads. */}
        <img src={src + ".jpg"} alt={caption} draggable={false} referrerPolicy="no-referrer" onLoad={() => pan(1)} />
        <img className="figure-hd" src={src + "_lrg.jpg"} alt="" draggable={false} referrerPolicy="no-referrer"
          hidden={!ready} onLoad={() => setReady(true)} />
      </button>
    </div>
    <div className="figure-pan" role="group" aria-label="View part of the figure">
      {["Left", "Centre", "Right"].map((name, index) =>
        <button key={name} type="button" aria-pressed={position === index} onClick={() => pan(index)}>{name}</button>)}
    </div>
    <button className="figure-return" type="button" onClick={close}>Return to overview</button>
  </>;
}

export default function ResearchFigure({ paper, compact = false, inline }: { paper: Publication; compact?: boolean; inline?: InlineView }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const thumbnail = useRef<HTMLImageElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [opened, setOpened] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [standard, setStandard] = useState(false);
  // A prerendered image may finish loading before React attaches its listeners.
  useEffect(() => {
    const image = thumbnail.current;
    if (image?.complete && !image.naturalWidth) setUnavailable(true);
  }, []);
  if (!paper.story?.figure) return null;
  const { pii, number, caption } = paper.story.figure;
  const base = `https://ars.els-cdn.com/content/image/1-s2.0-${pii}-gr${number}`;
  const source = `https://www.sciencedirect.com/science/article/pii/${pii}#fig${number}`;
  const captionId = `caption-${paper.id}`;
  const description = <><strong>Fig. {number}</strong> {caption}</>;
  const shortCaption = paper.story.summary?.mobile?.caption ?? paper.story.summary?.caption ?? caption;
  return <figure className={`research-figure research-figure-${paper.id}${compact ? " research-figure-compact" : ""}`}>
    {unavailable ? <a className="figure-unavailable" href={source} target="_blank" rel="noreferrer">
      <strong>Figure {number} on ScienceDirect</strong>
      <span>Open the article to view this figure.</span>
    </a> : inline?.expanded ? <FigureDetail src={base} caption={caption} close={inline.toggle} /> :
    <button type="button" className="figure-trigger" aria-label={`Enlarge figure ${number} · ${paper.story.headline}`}
      aria-haspopup={inline ? undefined : "dialog"} onClick={inline?.toggle ?? (() => { setOpened(true); dialog.current?.showModal(); })}>
      <img src={base + ".jpg"} ref={thumbnail} alt={caption} onError={() => setUnavailable(true)} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
      <span className="figure-enlarge" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" />
      </svg></span>
    </button>}
    <figcaption>{inline
      ? <a className="figure-source" href={source} target="_blank" rel="noreferrer">Fig. {number} · {shortCaption}</a>
      : <>{compact && paper.story.summary ? <><strong>Fig. {number}</strong> {paper.story.summary.caption}</> : description} <a href={source} target="_blank" rel="noreferrer">ScienceDirect</a></>}</figcaption>
    <dialog className="figure-dialog" ref={dialog} aria-labelledby={captionId}
      onClose={() => { setOpened(false); setZoom(false); }}
      onClick={event => { if (event.currentTarget === event.target) dialog.current?.close(); }}>
      <div className="figure-toolbar"><span>{paper.story.headline}</span>
        <button type="button" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>{zoom ? "Fit" : "Zoom in"}</button>
        <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      </div>
      <div className={zoom ? "figure-scroll zoomed" : "figure-scroll"} tabIndex={0}>
        {opened && <img src={base + (standard ? ".jpg" : "_lrg.jpg")} referrerPolicy="no-referrer" onError={() => setStandard(true)} alt={caption} />}
      </div>
      <p id={captionId}>{description} <a href={source} target="_blank" rel="noreferrer">ScienceDirect</a></p>
    </dialog>
  </figure>;
}
