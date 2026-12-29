import assert from "node:assert/strict";
import { test } from "node:test";
import { generateGeminiText, embedGeminiText, GEMINI_EMBEDDING_DIMENSIONS } from "../src/lib/gemini";

test("Gemini REST request contract and secret handling", async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  const previousFetch = globalThis.fetch;
  try {
    delete process.env.GEMINI_API_KEY;
    globalThis.fetch = async () => { throw new Error("Unexpected API call"); };
    await assert.rejects(generateGeminiText("System", [], "Hello"), /GEMINI_API_KEY is not configured/);

    process.env.GEMINI_API_KEY = "unit-test-key";
    globalThis.fetch = async (input, init) => {
      assert.equal(String(input), "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent");
      assert.equal(new Headers(init?.headers).get("x-goog-api-key"), "unit-test-key");
      assert.equal(String(input).includes("unit-test-key"), false);
      const body = JSON.parse(String(init?.body));
      assert.deepEqual(body.systemInstruction.parts, [{ text: "System" }]);
      assert.equal(body.contents[1].role, "model");
      assert.equal(body.contents[2].parts[0].text, "Question");
      return Response.json({ candidates: [{ content: { parts: [{ thought: true, text: "hidden" }, { text: "Answer" }] } }] });
    };
    assert.equal(await generateGeminiText("System", [{ role: "user", content: "Hi" }, { role: "assistant", content: "Hello" }], "Question"), "Answer");

    globalThis.fetch = async (input, init) => {
      assert.ok(String(input).endsWith("/gemini-embedding-001:embedContent"));
      const body = JSON.parse(String(init?.body));
      assert.equal(body.taskType, "RETRIEVAL_QUERY");
      assert.equal(body.outputDimensionality, 1536);
      return Response.json({ embedding: { values: Array(GEMINI_EMBEDDING_DIMENSIONS).fill(2) } });
    };
    const embedding = await embedGeminiText("query", "RETRIEVAL_QUERY");
    assert.equal(embedding.length, 1536);
    assert.ok(Math.abs(embedding.reduce((sum, value) => sum + value * value, 0) - 1) < 1e-10);

    globalThis.fetch = async () => Response.json({ embedding: { values: [1] } });
    await assert.rejects(embedGeminiText("document", "RETRIEVAL_DOCUMENT"), /invalid embedding/);
    globalThis.fetch = async () => new Response("sensitive provider body", { status: 429 });
    await assert.rejects(generateGeminiText("System", [], "Hello"), (error: unknown) =>
      error instanceof Error && error.message.includes("429") && !error.message.includes("sensitive provider body"));
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});
