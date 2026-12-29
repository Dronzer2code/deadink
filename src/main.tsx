import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./app";
import "./index.css";

/** Scales the 1440 px landing canvas to fit windows between 1200 and 1440 px. */
const fit = () => {
  const width = document.documentElement.clientWidth;
  document.documentElement.style.setProperty("--fit", String(Math.min(1, width / 1440)));
};
fit();
addEventListener("resize", fit);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
