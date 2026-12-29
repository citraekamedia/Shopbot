import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GEMINI_CHAT_MODEL, GEMINI_EMBEDDING_MODEL, GEMINI_EMBEDDING_DIMENSIONS, isGeminiConfigured } from "@/lib/gemini";
import { ConnectionTest } from "./connection-test";

export default function AISettingsPage() {
  const configured = isGeminiConfigured();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">AI Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">Google Gemini configuration for Shopbot.</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Google Gemini</CardTitle>
          <CardDescription>Chatbot and knowledge base provider</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="divide-y rounded-lg border text-sm">
            <div className="flex flex-wrap justify-between gap-2 p-3"><dt>Chat model</dt><dd className="font-medium">{GEMINI_CHAT_MODEL}</dd></div>
            <div className="flex flex-wrap justify-between gap-2 p-3"><dt>Embedding model</dt><dd className="font-medium">{GEMINI_EMBEDDING_MODEL}</dd></div>
            <div className="flex justify-between gap-2 p-3"><dt>Embedding dimensions</dt><dd className="font-medium">{GEMINI_EMBEDDING_DIMENSIONS}</dd></div>
            <div className="flex justify-between gap-2 p-3"><dt>API key</dt><dd className="font-medium">{configured ? "Configured on server" : "Not configured"}</dd></div>
          </dl>
          <p className="text-sm text-muted-foreground">
            Set GEMINI_API_KEY in Vercel Environment Variables or your local server environment.
            The key is never displayed or sent to the browser. Redeploy after changing Vercel environment variables.
          </p>
          <ConnectionTest configured={configured} />
        </CardContent>
      </Card>
    </div>
  );
}
