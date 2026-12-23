import { Route, Routes } from "react-router";
import { CatalogPage } from "./pages/CatalogPage";
import { ConfiguratorPage } from "./pages/ConfiguratorPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { QuotePage } from "./pages/QuotePage";
import { QuotesPage } from "./pages/QuotesPage";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<CatalogPage />} />
      <Route path="/solutions/:id" element={<ConfiguratorPage />} />
      <Route path="/quotes" element={<QuotesPage />} />
      <Route path="/quotes/:id" element={<QuotePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
