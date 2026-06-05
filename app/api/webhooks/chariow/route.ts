import { NextRequest, NextResponse } from "next/server";
import {
  processChariowWebhook,
  verifyWebhookSignature,
} from "@/lib/services/webhook-chariow";

/**
 * Chariow webhook endpoint.
 *
 * Events handled:
 *   - sale.created → status success
 *   - sale.failed  → status failed
 *
 * Flow:
 *   1. Verify signature (CHARIOW_WEBHOOK_SECRET in production)
 *   2. Parse JSON body
 *   3. Resolve user_id via profiles.chariow_api_key
 *   4. Map chariow product_id → products.chariow_product_id
 *   5. INSERT into sales (service role, bypasses RLS)
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-chariow-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const result = await processChariowWebhook(payload);

  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: 422 });
  }

  return NextResponse.json({ message: result.message });
}
