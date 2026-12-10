import React from "react";
import ReactDOM from "react-dom/client";
import { PopupApp } from "./PopupApp";

const container = document.getElementById("popup-root");
if (container === null) {
  throw new Error("popup-root element is missing from popup.html");
}

ReactDOM.createRoot(container).render(
  <React.StrictMode>
    <PopupApp />
  </React.StrictMode>,
);
