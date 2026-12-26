import { createRoot, hydrateRoot } from "react-dom/client";
import Home from "./Home";
import Cv from "./Cv";
import PaperDetail from "./PaperDetail";
import "./globals.css";
import "./refinements.css";
import "./network.css";
import "./figures.css";
import "./portal.css";
import "./paper-update.css";
import "./cv-update.css";

const root = document.getElementById("root")!;
const paperMatch = window.location.pathname.match(/\/papers\/(\d+)\.html$/);
const short = window.location.pathname.endsWith("/short-cv.html");
const Page = short || window.location.pathname.endsWith("/cv.html") ? <Cv short={short} /> : paperMatch ? <PaperDetail id={Number(paperMatch[1])} /> : <Home />;
if (short) document.title = "Short CV · Ruihong Xie";
else if (window.location.pathname.endsWith("/cv.html")) document.title = "Curriculum Vitae · Ruihong Xie";
if (root.querySelector("main")) {
  hydrateRoot(root, Page);
} else {
  createRoot(root).render(Page);
}
