/**
 * Populate only missing Gemini vectors. Original OpenAI vectors and data stay intact.
 * Usage: npm run backfill:embeddings (after applying the Gemini migration)
 */
import { createClient } from "@supabase/supabase-js";
import { generateEmbedding, productToText, faqToText } from "../src/lib/embeddings";
import { config } from "dotenv";
import { resolve } from "path";

config({ path: resolve(process.cwd(), ".env.local") });
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key || !process.env.GEMINI_API_KEY?.trim()) {
  throw new Error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and GEMINI_API_KEY.");
}
const supabase = createClient(url, key);

async function backfillProducts() {
  let count = 0;
  while (true) {
    const { data, error } = await supabase.from("products")
      .select("id, name, price, stock").is("gemini_embedding", null).order("id").limit(50);
    if (error) throw new Error("Product lookup failed: " + error.message);
    if (!data?.length) break;
    for (const row of data) {
      const vector = await generateEmbedding(productToText(row));
      const { error: updateError, data: updated } = await supabase.from("products")
        .update({ gemini_embedding: JSON.stringify(vector) })
        .eq("id", row.id).eq("name", row.name).eq("price", row.price).eq("stock", row.stock)
        .is("gemini_embedding", null).select("id");
      if (updateError) throw new Error("Product update failed: " + updateError.message);
      count += updated?.length ?? 0;
    }
  }
  console.log("Products indexed: " + count);
}
async function backfillFaqs() {
  let count = 0;
  while (true) {
    const { data, error } = await supabase.from("faqs")
      .select("id, question, answer").is("gemini_embedding", null).order("id").limit(50);
    if (error) throw new Error("FAQ lookup failed: " + error.message);
    if (!data?.length) break;
    for (const row of data) {
      const vector = await generateEmbedding(faqToText(row));
      const { error: updateError, data: updated } = await supabase.from("faqs")
        .update({ gemini_embedding: JSON.stringify(vector) })
        .eq("id", row.id).eq("question", row.question).eq("answer", row.answer)
        .is("gemini_embedding", null).select("id");
      if (updateError) throw new Error("FAQ update failed: " + updateError.message);
      count += updated?.length ?? 0;
    }
  }
  console.log("FAQs indexed: " + count);
}
async function main() {
  await backfillProducts();
  await backfillFaqs();
  console.log("Gemini embedding backfill complete.");
}
main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Backfill failed.");
  process.exitCode = 1;
});
