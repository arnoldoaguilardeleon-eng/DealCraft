import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useSaveQuote } from "./useSaveQuote";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("envía solo la selección y devuelve la cotización guardada", async () => {
  const saved = { id: "abc", quote: { lines: [], monthlyTotalCents: 0 } };
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: saved }), { status: 201 }));
  vi.stubGlobal("fetch", fetchMock);
  const { result } = renderHook(() => useSaveQuote());

  await act(async () => {
    expect(await result.current.save("nova-crm", ["nova-embudo"], 3)).toEqual(saved);
  });
  expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body)).toEqual({ solutionId: "nova-crm", optionIds: ["nova-embudo"], users: 3 });
});

test("un 422 deja un mensaje de error", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 422 })));
  const { result } = renderHook(() => useSaveQuote());
  await act(async () => {
    await result.current.save("nova-crm", [], 3);
  });
  expect(result.current.state.status).toBe("error");
});
