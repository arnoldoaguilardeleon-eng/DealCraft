import { Route, Routes } from "react-router";
import { CatalogPage } from "./pages/CatalogPage";
import { ConfiguratorPage } from "./pages/ConfiguratorPage";
import { NotFoundPage } from "./pages/NotFoundPage";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<CatalogPage />} />
      <Route path="/solutions/:id" element={<ConfiguratorPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
