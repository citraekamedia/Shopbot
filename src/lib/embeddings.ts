import { embedGeminiText } from "./gemini";

export async function generateEmbedding(text: string, taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY" = "RETRIEVAL_DOCUMENT"): Promise<number[]> {
  return embedGeminiText(text, taskType);
}

export function productToText(product: {
  name: string;
  price: number;
  stock: number;
}): string {
  return `${product.name} - $${product.price} - ${product.stock} in stock`;
}

export function faqToText(faq: { question: string; answer: string }): string {
  return `Q: ${faq.question}\nA: ${faq.answer}`;
}
