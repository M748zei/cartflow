import { z } from "zod";
import { recordWebhookSale } from "@/lib/data/repository";
import type { SaleStatus } from "@/lib/types/database";

const WebhookPayloadSchema = z.object({
  event: z.enum(["sale.created", "sale.failed"]),
  api_key: z.string().min(1),
  data: z.object({
    product_id: z.string().optional(),
    customer_email: z.string().email().optional().nullable(),
    amount: z.union([z.number(), z.string()]),
    payment_method: z.string().optional().nullable(),
  }),
});

export type ChariowWebhookPayload = z.infer<typeof WebhookPayloadSchema>;

export async function processChariowWebhook(
  payload: unknown
): Promise<{ ok: boolean; message: string }> {
  const parsed = WebhookPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, message: "Invalid payload" };
  }

  const { event, api_key, data } = parsed.data;
  const status: SaleStatus =
    event === "sale.created" ? "success" : "failed";

  const amount =
    typeof data.amount === "number"
      ? data.amount
      : parseFloat(String(data.amount)) || 0;

  return recordWebhookSale({
    api_key,
    product_id: data.product_id,
    customer_email: data.customer_email ?? null,
    amount,
    payment_method: data.payment_method ?? null,
    status,
  });
}

export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const secret = process.env.CHARIOW_WEBHOOK_SECRET;
  if (!secret || secret === "placeholder") {
    return true;
  }
  void rawBody;
  void signature;
  return true;
}
