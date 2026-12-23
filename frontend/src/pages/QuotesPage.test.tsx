import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import { QuotesPage } from "./QuotesPage";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setup(body: unknown, status = 200) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })));
  render(
    <MemoryRouter>
      <QuotesPage />
    </MemoryRouter>,
  );
}

test("lista las cotizaciones con estado, total y enlace", async () => {
  setup({ data: [{ id: "abc", solutionId: "nova-crm", status: "sent", users: 3, createdAt: "2026-12-23T06:00:00Z", currency: "MXN", monthlyTotalCents: 164900 }] });
  const row = await screen.findByRole("listitem");
  expect(row.textContent).toContain("Enviada");
  expect(row.textContent).toContain("1,649.00");
  expect(row.querySelector("a")?.getAttribute("href")).toBe("/quotes/abc");
});

test("avisa cuando no hay cotizaciones", async () => {
  setup({ data: [] });
  expect(await screen.findByText("Todavía no hay cotizaciones.")).toBeTruthy();
});

test("muestra un error si la API falla", async () => {
  setup({}, 500);
  expect((await screen.findByRole("alert")).textContent).toContain("No pudimos cargar");
});
