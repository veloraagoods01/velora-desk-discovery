import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { storedPartsSchema, type StoredMessage } from "./messages";

const idInput = (d: unknown) => z.object({ id: z.uuid() }).parse(d);

export const listChats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("helper_chats")
      .select("id, title, updated_at")
      .order("updated_at", { ascending: false })
      .order("id")
      .limit(50);
    if (error) throw new Error(error.message);
    return data;
  });

export const createChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("helper_chats")
      .insert({ user_id: context.userId })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return data;
  });

export const getChat = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idInput)
  .handler(async ({ context, data }) => {
    const { data: chat, error } = await context.supabase
      .from("helper_chats")
      .select("id, title")
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!chat) return null;
    const { data: rows, error: rowsError } = await context.supabase
      .from("helper_messages")
      .select("id, role, parts")
      .eq("chat_id", data.id)
      .order("created_at")
      .order("id")
      .limit(400);
    if (rowsError) throw new Error(rowsError.message);
    const messages: StoredMessage[] = rows.map((row) => {
      const parts = storedPartsSchema.safeParse(row.parts);
      return {
        id: row.id,
        role: row.role === "assistant" ? "assistant" : "user",
        parts: parts.success ? parts.data : [],
      };
    });
    return { id: chat.id, title: chat.title, messages };
  });

export const deleteChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(idInput)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("helper_chats").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const chatsKey = ["helper", "chats"] as const;
export const chatsQueryOptions = queryOptions({ queryKey: chatsKey, queryFn: () => listChats() });
export const chatQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ["helper", "chat", id],
    queryFn: () => getChat({ data: { id } }),
    // Always read the saved chat again: a cached copy would miss the latest messages.
    gcTime: 0,
    staleTime: 0,
  });
