import { notifyOwner } from "@lovable.dev/email-js";

type Unanswered = { userId: string; email: string | null; chatId: string; question: string };

/** Saves a question the helper could not answer, then emails the project owner about it. */
export async function passToOwner({ userId, email, chatId, question }: Unanswered) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const id = crypto.randomUUID();
  const { error } = await supabaseAdmin
    .from("unanswered_questions")
    .insert({ id, user_id: userId, shopper_email: email, chat_id: chatId, question });
  if (error) {
    console.error("Could not save an unanswered question", error.message);
    return { saved: false };
  }
  await notifyOwner(
    {
      subject: "Velora Goods: a shopper's question needs your answer",
      text: `The product helper could not answer this from the catalog:\n\n${question}\n\nShopper: ${
        email ?? "no email address on the account"
      }`,
      replyTo: email ?? undefined,
    },
    { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `unanswered-${id}` },
  );
  return { saved: true };
}
