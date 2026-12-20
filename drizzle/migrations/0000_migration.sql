CREATE TABLE public.helper_chats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL DEFAULT 'New chat',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX helper_chats_user_updated_idx ON public.helper_chats (user_id, updated_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.helper_chats TO authenticated;
GRANT ALL ON public.helper_chats TO service_role;
ALTER TABLE public.helper_chats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Shoppers read own chats" ON public.helper_chats FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Shoppers create own chats" ON public.helper_chats FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Shoppers update own chats" ON public.helper_chats FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Shoppers delete own chats" ON public.helper_chats FOR DELETE TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.helper_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL REFERENCES public.helper_chats(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  parts jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX helper_messages_chat_created_idx ON public.helper_messages (chat_id, created_at);
CREATE INDEX helper_messages_user_idx ON public.helper_messages (user_id);
GRANT SELECT, INSERT ON public.helper_messages TO authenticated;
GRANT ALL ON public.helper_messages TO service_role;
ALTER TABLE public.helper_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Shoppers read own messages" ON public.helper_messages FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Shoppers add messages to own chats" ON public.helper_messages FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND chat_id IN (SELECT id FROM public.helper_chats WHERE user_id = (select auth.uid())));

-- Questions the helper could not answer from the catalog. Only server code reads or writes them.
CREATE TABLE public.unanswered_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id uuid REFERENCES public.helper_chats(id) ON DELETE SET NULL,
  user_id uuid NOT NULL,
  shopper_email text,
  question text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX unanswered_questions_chat_idx ON public.unanswered_questions (chat_id);
CREATE INDEX unanswered_questions_created_idx ON public.unanswered_questions (created_at DESC);
GRANT ALL ON public.unanswered_questions TO service_role;
ALTER TABLE public.unanswered_questions ENABLE ROW LEVEL SECURITY;