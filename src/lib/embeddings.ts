import OpenAI from "openai";

function createOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured. Set it in the server environment.");
  }
  return new OpenAI({ apiKey });
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await createOpenAIClient().embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });
  return response.data[0].embedding;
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
