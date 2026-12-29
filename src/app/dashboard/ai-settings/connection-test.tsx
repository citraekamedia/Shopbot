"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { testGeminiConnection } from "./actions";

export function ConnectionTest({ configured }: { configured: boolean }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  async function test() {
    setPending(true);
    setResult(null);
    try {
      setResult(await testGeminiConnection());
    } catch {
      setResult({ ok: false, message: "Connection test failed. Please try again." });
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="space-y-3">
      <Button type="button" disabled={!configured || pending} onClick={test}>
        {pending ? "Testing..." : "Test Connection"}
      </Button>
      {result && <p role="status" className={result.ok ? "text-sm text-green-600" : "text-sm text-destructive"}>{result.message}</p>}
    </div>
  );
}
