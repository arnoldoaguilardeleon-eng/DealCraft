import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { StatusActions } from "./StatusActions";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setup(status: "draft" | "sent" | "accepted", response = 200) {
  const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: response }));
  vi.stubGlobal("fetch", fetchMock);
  const onChanged = vi.fn();
  render(<StatusActions id="abc" status={status} onChanged={onChanged} />);
  return { fetchMock, onChanged };
}

test("un borrador se marca como enviado", async () => {
  const { fetchMock, onChanged } = setup("draft");
  fireEvent.click(screen.getByRole("button", { name: "Marcar como enviada" }));
  await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
  expect(fetchMock).toHaveBeenCalledWith("/api/quotes/abc/status", expect.objectContaining({ method: "PATCH", body: '{"status":"sent"}' }));
});

test("una aceptada no ofrece botones", () => {
  setup("accepted");
  expect(screen.queryByRole("button")).toBeNull();
});

test("un 409 vuelve a leer el estado", async () => {
  const { onChanged } = setup("sent", 409);
  fireEvent.click(screen.getByRole("button"));
  await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
});

test("un 500 muestra el error y no recarga", async () => {
  const { onChanged } = setup("draft", 500);
  fireEvent.click(screen.getByRole("button"));
  expect((await screen.findByRole("alert")).textContent).toContain("No se pudo");
  expect(onChanged).not.toHaveBeenCalled();
});
