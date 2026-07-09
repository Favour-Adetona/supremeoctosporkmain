"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function SubscribeCompleteContent() {
  const search = useSearchParams();
  const reference = search?.get("reference") || "";
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    if (!reference) return;

    const run = async () => {
      setStatus("loading");
      try {
        const res = await fetch(`/api/paystack/verify-json?reference=${encodeURIComponent(reference)}`);
        const data = await res.json();
        if (res.ok && data.success) {
          setResult(data);
          setStatus("success");
        } else {
          setResult(data);
          setStatus("error");
        }
      } catch (e) {
        setResult({ error: (e as Error).message });
        setStatus("error");
      }
    };

    run();
  }, [reference]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-xl w-full bg-white p-6 rounded shadow">
        <h1 className="text-2xl font-bold mb-4">Subscription Completion</h1>
        {!reference && <p className="text-sm text-gray-600">No payment reference found in URL.</p>}
        
        {reference && status === "loading" && <p>Verifying payment and creating accounts... Please wait.</p>}
        
        {status === "success" && (
          <div>
            <p className="text-green-600 font-medium">Subscription completed successfully.</p>
            <pre className="mt-4 p-3 bg-gray-50 rounded text-sm overflow-auto">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}
        
        {status === "error" && (
          <div>
            <p className="text-red-600 font-medium">There was an error processing the payment.</p>
            <pre className="mt-4 p-3 bg-gray-50 rounded text-sm overflow-auto">
              {JSON.stringify(result, null, 2)}
            </pre>
            <p className="mt-3 text-sm text-gray-600">Check server logs for details.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SubscribeCompletePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Verifying payment...</div>}>
      <SubscribeCompleteContent />
    </Suspense>
  );
}