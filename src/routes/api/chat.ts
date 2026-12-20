import { createFileRoute } from "@tanstack/react-router";
import { createUIMessageStreamResponse } from "ai";
import { z } from "zod";

import { MAX_QUESTION_LENGTH } from "@/lib/helper/messages";

const bodySchema = z.object({
  chatId: z.uuid(),
  text: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
});

// Streams the product helper's answer into one of the signed-in shopper's chats.
export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { userDb } = await import("@/lib/helper/user-db.server");
        const db = await userDb(request);
        if (!db) return new Response("Sign in to use the product helper.", { status: 401 });

        const body = bodySchema.safeParse(await request.json().catch(() => null));
        if (!body.success) return new Response("Invalid message.", { status: 400 });

        const { answerStream } = await import("@/lib/helper/answer.server");
        const stream = await answerStream(db, body.data.chatId, body.data.text);
        if (!stream) return new Response("Chat not found.", { status: 404 });
        return createUIMessageStreamResponse({
          stream,
          headers: { "Cache-Control": "private, no-store" },
        });
      },
    },
  },
});
