import { renderToString } from "react-dom/server";
import Home from "./Home";
import Cv from "./Cv";
import PaperDetail from "./PaperDetail";

export function render() {
  return renderToString(<Home />);
}

export function renderCv() {
  return renderToString(<Cv />);
}

export function renderPaper(id: number) {
  return renderToString(<PaperDetail id={id} />);
}
