import { createRoot, hydrateRoot } from "react-dom/client";
import Home from "./Home";
import Cv from "./Cv";
import PaperDetail from "./PaperDetail";
import "./globals.css";
import "./refinements.css";
import "./network.css";
import "./figures.css";

const root = document.getElementById("root")!;
const paperMatch = window.location.pathname.match(/\/papers\/(\d+)\.html$/);
const Page = window.location.pathname.endsWith("/cv.html") ? <Cv /> : paperMatch ? <PaperDetail id={Number(paperMatch[1])} /> : <Home />;
if (window.location.pathname.endsWith("/cv.html")) document.title = "Curriculum Vitae · Ruihong Xie";
if (root.querySelector("main")) {
  hydrateRoot(root, Page);
} else {
  createRoot(root).render(Page);
}
