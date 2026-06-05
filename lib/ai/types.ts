/** Contexte produit passé à chaque skill */
export interface ProductContext {
  id: string;
  title: string;
  description: string;
  priceFcfa: number;
  imageUrl: string | null;
  chariowId: string | null;
  persona?: string | null;
}

export type SkillId = "content" | "conversion" | "retention" | "visual";

export type ContentAction =
  | "twitter_thread"
  | "whatsapp_followup"
  | "facebook_ad"
  | "tiktok_script"
  | "sales_argument"
  | "faq"
  | "welcome_email";
export type ConversionAction =
  | "copy_audit"
  | "pricing_strategy"
  | "bundle_offer"
  | "upsell_offer";
export type RetentionAction = "failed_payment_message" | "abandoned_cart";
export type VisualAction = "midjourney_prompt" | "ad_concepts";

export type SkillAction =
  | ContentAction
  | ConversionAction
  | RetentionAction
  | VisualAction;

export interface GroqSkillResponse {
  content: string;
  skill: SkillId;
  action: SkillAction;
  model: string;
}

export const SKILL_ACTIONS: Record<SkillId, readonly SkillAction[]> = {
  content: [
    "twitter_thread",
    "whatsapp_followup",
    "facebook_ad",
    "tiktok_script",
    "sales_argument",
    "faq",
    "welcome_email",
  ],
  conversion: ["copy_audit", "pricing_strategy", "bundle_offer", "upsell_offer"],
  retention: ["failed_payment_message", "abandoned_cart"],
  visual: ["midjourney_prompt", "ad_concepts"],
} as const;

export function isValidSkillAction(
  skill: SkillId,
  action: string
): action is SkillAction {
  return (SKILL_ACTIONS[skill] as readonly string[]).includes(action);
}
