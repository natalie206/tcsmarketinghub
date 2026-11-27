import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "@puckeditor/core/puck.css";
import "./site/site.css";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
