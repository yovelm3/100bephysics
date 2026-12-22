import { afterEach, describe, expect, it, vi } from "vitest";
import { askGemini, cleanTurns, geminiBody, readGemini, systemPrompt, MAX_CHARS, MAX_TURNS, type PartContext } from "./assistant";

const ctx: PartContext = { label: "ב", stem: "גוף נזרק", question: "חשבו את הגובה", concepts: ["זריקה אנכית"], steps: ["משוואת המהירות"] };

describe("the helper's instructions", () => {
  it("say it never solves, answers a request for the solution playfully, and carry the part", () => {
    const s = systemPrompt(ctx);
    expect(s).toMatch(/אל תפתור/);
    expect(s).toMatch(/משועשע/);
    expect(s).toMatch(/לפתרון המלא/);
    expect(s).toMatch(/g שווה 10/);
    expect(s).toContain("סעיף ב. חשבו את הגובה");
  });
});

describe("cleanTurns", () => {
  it("keeps the last turns, trims long ones, and needs the student to speak last", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "x".repeat(900) }));
    many.push({ role: "user", text: "שאלה" });
    const t = cleanTurns(many)!;
    expect(t.length).toBeLessThanOrEqual(MAX_TURNS);
    expect(t[0].role).toBe("user");
    expect(Math.max(...t.map((x) => x.text.length))).toBeLessThanOrEqual(MAX_CHARS);
    expect(cleanTurns([{ role: "assistant", text: "שלום" }])).toBeNull();
    expect(cleanTurns([{ role: "system", text: "x" }])).toBeNull();
    expect(cleanTurns("x")).toBeNull();
  });
});

describe("Gemini request and reply", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("maps the roles and strips formatting from the reply", () => {
    const b = geminiBody(ctx, [{ role: "user", text: "מה זה?" }, { role: "assistant", text: "כך" }, { role: "user", text: "ועוד" }]);
    expect(b.contents.map((c) => c.role)).toEqual(["user", "model", "user"]);
    expect(readGemini({ candidates: [{ content: { parts: [{ text: "**שלום** $x$" }] } }] })).toBe("שלום x");
    expect(readGemini({ candidates: [] })).toBeNull();
  });

  it("no key: a configuration error, and nothing is sent", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const f = vi.fn();
    expect(await askGemini(ctx, [{ role: "user", text: "היי" }], f as unknown as typeof fetch)).toEqual({ ok: false, reason: "config" });
    expect(f).not.toHaveBeenCalled();
  });

  it("the free quota ran out (429): busy; a good reply: the text; the key goes in a header, not the URL", async () => {
    vi.stubEnv("GEMINI_API_KEY", "k-test");
    const busy = vi.fn(async () => Response.json({ error: { status: "RESOURCE_EXHAUSTED", message: "quota" } }, { status: 429 }));
    const r = await askGemini(ctx, [{ role: "user", text: "היי" }], busy as unknown as typeof fetch, 0);
    expect(r).toMatchObject({ ok: false, reason: "busy" });
    expect(!r.ok && r.detail).toContain("RESOURCE_EXHAUSTED");
    expect(busy).toHaveBeenCalledTimes(2); // the second model was tried
    expect(JSON.stringify(r)).not.toContain("k-test");
    const good = vi.fn(async (url: string, init: RequestInit) => (void url, void init, Response.json({ candidates: [{ content: { parts: [{ text: "בטח" }] } }] })));
    expect(await askGemini(ctx, [{ role: "user", text: "היי" }], good as unknown as typeof fetch)).toEqual({ ok: true, text: "בטח" });
    const [url, init] = good.mock.calls[0];
    const bad = vi.fn(async () => Response.json({ error: { status: "PERMISSION_DENIED", message: "API key not valid" } }, { status: 403 }));
    expect(await askGemini(ctx, [{ role: "user", text: "היי" }], bad as unknown as typeof fetch, 0)).toMatchObject({ reason: "error" });
    expect(bad).toHaveBeenCalledTimes(1); // a bad key: no other model is tried
    expect(url).not.toContain("k-test");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("k-test");
  });
});
