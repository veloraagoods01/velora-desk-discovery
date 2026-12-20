import type { UIMessage } from "ai";
import { z } from "zod";

/** The one action the helper can take: hand a question it cannot answer to the store owner. */
export type HelperTools = {
  pass_to_owner: { input: { question: string }; output: { saved: boolean } };
};

export type HelperMessage = UIMessage<never, never, HelperTools>;

const textPart = z.object({ type: z.literal("text"), text: z.string() });
const passPart = z.object({
  type: z.literal("tool-pass_to_owner"),
  toolCallId: z.string(),
  state: z.literal("output-available"),
  input: z.object({ question: z.string() }),
  output: z.object({ saved: z.boolean() }),
});

/** The message parts the store saves for each chat message. */
export const storedPartsSchema = z.array(z.discriminatedUnion("type", [textPart, passPart]));
export type StoredPart = z.infer<typeof storedPartsSchema>[number];

export type StoredMessage = { id: string; role: "user" | "assistant"; parts: StoredPart[] };

export function messageText(parts: readonly { type: string; text?: string }[]): string {
  return parts
    .map((part) => (part.type === "text" ? (part.text ?? "") : ""))
    .join("")
    .trim();
}

export const MAX_QUESTION_LENGTH = 2000;
