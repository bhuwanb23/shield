import React from "react";
import ReactDOM from "react-dom/client";
import { OptionsPage } from "./OptionsPage";

const container = document.getElementById("options-root");
if (container === null) {
  throw new Error("options-root element is missing from options.html");
}

ReactDOM.createRoot(container).render(
  <React.StrictMode>
    <OptionsPage />
  </React.StrictMode>,
);
