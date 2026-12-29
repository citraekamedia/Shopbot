"use server";

import { createClient } from "@/lib/supabase/server";
import { generateGeminiText, embedGeminiText } from "@/lib/gemini";

export async function testGeminiConnection(): Promise<{ ok: boolean; message: string }> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: "Unauthorized" };

  try {
    await generateGeminiText("Reply briefly.", [], "Reply with OK.");
    await embedGeminiText("Shopbot connection test", "RETRIEVAL_QUERY");
    return { ok: true, message: "Gemini chatbot and embedding endpoints responded successfully." };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Connection test failed." };
  }
}
