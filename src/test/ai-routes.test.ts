import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as chat } from "@/app/api/chat/route";
import { POST as scan } from "@/app/api/scan/route";
import { clearRateLimitsForTests } from "@/lib/server-rate-limit";

const upstream = vi.fn<typeof fetch>();
const post = (body: object) => new NextRequest("http://localhost/api/test", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

beforeEach(() => {
  clearRateLimitsForTests();
  vi.stubEnv("OPENAI_API_KEY", "local-test-placeholder");
  vi.stubGlobal("fetch", upstream.mockReset());
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("no key disables AI without inventing results or touching the provider", async () => {
  vi.stubEnv("OPENAI_API_KEY", "");
  expect((await chat(post({ message: "Field notes?" }))).status).toBe(503);
  const res = await scan(post({ description: "Cherry King" }));
  expect(res.status).toBe(503);
  expect(await res.json()).toMatchObject({ type: "unknown", confidence: "low" });
  expect(upstream).not.toHaveBeenCalled();
});

test("successful chat reads Responses output; empty replies are errors", async () => {
  upstream.mockResolvedValueOnce(Response.json({ output: [{ content: [{ type: "output_text", text: "Hello" }] }] }));
  expect(await (await chat(post({ message: "Hello" }))).json()).toMatchObject({ reply: "Hello" });
  upstream.mockResolvedValueOnce(Response.json({ output: [] }));
  expect((await chat(post({ message: "Hello again" }))).status).toBe(502);
});

test("sequential lookups use the current request and do not replay a previous result", async () => {
  for (const name of ["Cherry King", "Gelato"]) {
    upstream.mockResolvedValueOnce(Response.json({ output_text: JSON.stringify({
      name, type: "hybrid", confidence: "medium", thc_range: "Unknown", cbd_range: "Unknown",
      effects: [], flavors: [], similar_strains: [],
    }) }));
    const response = await scan(post({ description: name }));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ name, _provider: "openai" });
    const body = JSON.parse(String(upstream.mock.lastCall?.[1]?.body));
    expect(body.input[0].content[0].text).toContain(name);
    expect(body.store).toBe(false);
  }
});

test("network failure and unreadable provider payload never become successful scan results", async () => {
  upstream.mockRejectedValueOnce(new Error("offline"));
  expect((await scan(post({ description: "Cherry King" }))).status).toBe(503);
  upstream.mockResolvedValueOnce(Response.json({ output_text: "unusable" }));
  expect((await scan(post({ description: "Cherry King" }))).status).toBe(503);
  upstream.mockResolvedValueOnce(Response.json({ output_text: "{}" }));
  expect((await scan(post({ description: "Cherry King" }))).status).toBe(503);
});

test("network throttle returns retry instructions; invalid input never reaches the provider", async () => {
  for (let i = 0; i < 12; i++) expect((await scan(post({}))).status).toBe(400);
  const response = await scan(post({ description: "Cherry King" }));
  expect(response.status).toBe(429);
  expect(Number(response.headers.get("Retry-After"))).toBeGreaterThan(0);
  expect(upstream).not.toHaveBeenCalled();
});
