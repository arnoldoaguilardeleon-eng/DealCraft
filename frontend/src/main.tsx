import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { CatalogPage } from "./pages/CatalogPage";

const root = document.getElementById("root");
if (!root) throw new Error("Falta el elemento #root");

createRoot(root).render(
  <StrictMode>
    <CatalogPage />
  </StrictMode>,
);
