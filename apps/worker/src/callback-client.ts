import crypto from "node:crypto";

export interface WorkerCallbackPayload {
  jobId: string;
  nextStatus: string;
  progress: number;
  actualPlatformCredits?: number;
  errorMessage?: string;
  stepType?: string;
  provider?: string;
  model?: string;
  externalRequestId?: string;
}

export function buildSignedCallbackHeaders(rawBody: string, secret: string): Record<string, string> {
  const hmac = crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return {
    "Content-Type": "application/json",
    "x-worker-signature": `sha256=${hmac}`,
  };
}

export async function sendWorkerCallback(
  callbackUrl: string,
  secret: string,
  payload: WorkerCallbackPayload,
): Promise<{ ok: boolean; status: number }> {
  if (!secret.trim()) {
    throw new Error("WORKER_CALLBACK_SECRET is required to send worker callbacks.");
  }
  const rawBody = JSON.stringify(payload);
  const res = await fetch(callbackUrl, {
    method: "POST",
    headers: buildSignedCallbackHeaders(rawBody, secret),
    body: rawBody,
  });
  return { ok: res.ok, status: res.status };
}
