import { streamResponse } from "@lovable.dev/ai-gateway";
import { createUIMessageStream } from "ai";
import { z } from "zod";

import { fetchProducts } from "@/lib/shopify";

import { passToOwner } from "./escalation.server";
import { messageText, storedPartsSchema, type HelperMessage, type StoredPart } from "./messages";
import { helperInstructions } from "./prompt";
import type { UserDb } from "./user-db.server";

type InputItem =
  | { role: "user" | "assistant"; content: string }
  | { type: "function_call"; call_id: string; name: string; arguments: string }
  | { type: "function_call_output"; call_id: string; output: string };

const HISTORY_LIMIT = 40;
const MAX_ROUNDS = 3;
const questionArgs = z.object({ question: z.string().trim().min(1).max(2000) });

/** Earlier messages of the chat, oldest first, as plain text turns for the model. */
async function loadHistory(db: UserDb, chatId: string): Promise<InputItem[]> {
  const { data, error } = await db.supabase
    .from("helper_messages")
    .select("role, parts, created_at")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);
  if (error) throw new Error(`Could not load the chat: ${error.message}`);
  const turns: InputItem[] = [];
  for (const row of data.toReversed()) {
    const parts = storedPartsSchema.safeParse(row.parts);
    const text = parts.success ? messageText(parts.data) : "";
    if (text) turns.push({ role: row.role === "assistant" ? "assistant" : "user", content: text });
  }
  return turns;
}

/**
 * Saves the shopper's message, streams the helper's answer and saves it once it is complete.
 * Returns null when the chat does not belong to the shopper.
 */
export async function answerStream(db: UserDb, chatId: string, text: string) {
  const { data: chat, error: chatError } = await db.supabase
    .from("helper_chats")
    .select("id, title")
    .eq("id", chatId)
    .maybeSingle();
  if (chatError) throw new Error(`Could not open the chat: ${chatError.message}`);
  if (!chat) return null;

  const input = await loadHistory(db, chatId);
  input.push({ role: "user", content: text });

  const { error: saveError } = await db.supabase.from("helper_messages").insert({
    chat_id: chatId,
    user_id: db.userId,
    role: "user",
    parts: [{ type: "text", text }],
  });
  if (saveError) throw new Error(`Could not save the message: ${saveError.message}`);

  const title = chat.title === "New chat" ? text.slice(0, 60) : chat.title;
  const { error: touchError } = await db.supabase
    .from("helper_chats")
    .update({ title, updated_at: new Date().toISOString() })
    .eq("id", chatId);
  if (touchError) console.error("Could not update the chat", touchError.message);

  const instructions = helperInstructions(await fetchProducts(), db.email !== null);

  return createUIMessageStream<HelperMessage>({
    onError: (error) => {
      console.error("Product helper failed", error);
      return "The helper could not answer just now. Please try again.";
    },
    execute: async ({ writer }) => {
      const saved: StoredPart[] = [];
      let passed = false;

      for (let round = 0; round < MAX_ROUNDS; round += 1) {
        const stream = await streamResponse({
          model: "openai/gpt-6-astra",
          instructions,
          input,
          tools: [
            {
              type: "function",
              name: "pass_to_owner",
              description:
                "Pass a shopper's question that the catalog does not answer to the store owner.",
              strict: true,
              parameters: {
                type: "object",
                properties: {
                  question: {
                    type: "string",
                    description: "The question, understandable without the chat.",
                  },
                },
                required: ["question"],
                additionalProperties: false,
              },
            },
          ],
        });

        const textId = `text-${round}`;
        let answer = "";
        const calls: { call_id: string; name: string; arguments: string }[] = [];
        for await (const event of stream) {
          if (event.type === "response.output_text.delta") {
            if (!answer) writer.write({ type: "text-start", id: textId });
            answer += event.delta;
            writer.write({ type: "text-delta", id: textId, delta: event.delta });
          } else if (event.type === "response.output_item.done") {
            if (event.item.type === "function_call") {
              calls.push({
                call_id: event.item.call_id,
                name: event.item.name,
                arguments: event.item.arguments,
              });
            }
          } else if (event.type === "response.failed" || event.type === "error") {
            throw new Error("The model did not finish its answer");
          }
        }
        if (answer) {
          writer.write({ type: "text-end", id: textId });
          saved.push({ type: "text", text: answer });
        }
        if (calls.length === 0) break;

        for (const call of calls) {
          input.push({ type: "function_call", ...call });
          let args: unknown = null;
          try {
            args = JSON.parse(call.arguments);
          } catch {
            args = null;
          }
          const parsed = questionArgs.safeParse(args);
          if (call.name !== "pass_to_owner" || !parsed.success || passed) {
            const output = passed ? "Already passed on in this reply." : "Invalid request.";
            input.push({ type: "function_call_output", call_id: call.call_id, output });
            continue;
          }
          passed = true;
          const question = { question: parsed.data.question };
          writer.write({
            type: "tool-input-available",
            toolCallId: call.call_id,
            toolName: "pass_to_owner",
            input: question,
          });
          const output = await passToOwner({
            userId: db.userId,
            email: db.email,
            chatId,
            question: question.question,
          });
          writer.write({ type: "tool-output-available", toolCallId: call.call_id, output });
          saved.push({
            type: "tool-pass_to_owner",
            toolCallId: call.call_id,
            state: "output-available",
            input: question,
            output,
          });
          input.push({
            type: "function_call_output",
            call_id: call.call_id,
            output: JSON.stringify(output),
          });
        }
      }

      if (saved.length === 0) return;
      const { error } = await db.supabase.from("helper_messages").insert({
        chat_id: chatId,
        user_id: db.userId,
        role: "assistant",
        parts: saved,
      });
      if (error) {
        console.error("Could not save the helper's answer", error.message);
        writer.write({ type: "error", errorText: "This answer could not be saved to your chat." });
      }
    },
  });
}
