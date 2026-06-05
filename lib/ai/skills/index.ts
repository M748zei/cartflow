import { getGroqModel } from "@/lib/ai/groq-client";
import type {
  ContentAction,
  ConversionAction,
  GroqSkillResponse,
  ProductContext,
  RetentionAction,
  SkillAction,
  SkillId,
  VisualAction,
} from "@/lib/ai/types";
import { isValidSkillAction } from "@/lib/ai/types";
import { runContentSkill } from "@/lib/ai/skills/content-generator";
import { runConversionSkill } from "@/lib/ai/skills/conversion-optimizer";
import { runRetentionSkill } from "@/lib/ai/skills/retention-rescuer";
import { runVisualSkill } from "@/lib/ai/skills/visual-prompt-engineer";

export async function executeSkill(
  skill: SkillId,
  action: string,
  product: ProductContext
): Promise<GroqSkillResponse> {
  if (!isValidSkillAction(skill, action)) {
    throw new Error(`Action "${action}" invalide pour le skill "${skill}"`);
  }

  let content: string;

  switch (skill) {
    case "content":
      content = await runContentSkill(action as ContentAction, product);
      break;
    case "conversion":
      content = await runConversionSkill(action as ConversionAction, product);
      break;
    case "retention":
      content = await runRetentionSkill(action as RetentionAction, product);
      break;
    case "visual":
      content = await runVisualSkill(action as VisualAction, product);
      break;
    default:
      throw new Error(`Skill inconnu: ${skill}`);
  }

  return {
    content,
    skill,
    action: action as SkillAction,
    model: getGroqModel(),
  };
}

export function parseSkillParam(param: string): SkillId | null {
  const valid: SkillId[] = ["content", "conversion", "retention", "visual"];
  return valid.includes(param as SkillId) ? (param as SkillId) : null;
}
