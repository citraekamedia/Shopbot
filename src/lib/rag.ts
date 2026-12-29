import { SupabaseClient } from "@supabase/supabase-js";
import { generateEmbedding } from "./embeddings";

export type SearchResult = {
  type: "product" | "faq";
  content: string;
  similarity: number;
};

export async function searchKnowledge(
  supabase: SupabaseClient,
  userId: string,
  query: string,
  topK = 5
): Promise<SearchResult[]> {
  const embedding = await generateEmbedding(query, "RETRIEVAL_QUERY");
  const embeddingStr = `[${embedding.join(",")}]`;

  const [{ data: products, error: productsError }, { data: faqs, error: faqsError }] = await Promise.all([
    supabase.rpc("match_products_gemini", {
      query_embedding: embeddingStr,
      match_count: topK,
      filter_user_id: userId,
    }),
    supabase.rpc("match_faqs_gemini", {
      query_embedding: embeddingStr,
      match_count: topK,
      filter_user_id: userId,
    }),
  ]);

  if (productsError || faqsError) {
    throw new Error("Gemini knowledge search failed. Verify that the Gemini embedding migration is applied.");
  }

  const results: SearchResult[] = [];

  if (products) {
    for (const p of products) {
      results.push({
        type: "product",
        content: `${p.name} - $${p.price} - ${p.stock} in stock`,
        similarity: p.similarity,
      });
    }
  }

  if (faqs) {
    for (const f of faqs) {
      results.push({
        type: "faq",
        content: `Q: ${f.question}\nA: ${f.answer}`,
        similarity: f.similarity,
      });
    }
  }

  results.sort((a, b) => b.similarity - a.similarity);
  return results.slice(0, topK);
}
