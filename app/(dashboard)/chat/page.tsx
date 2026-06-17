import { createClient } from "@/lib/supabase/server";
import { ChatClient } from "@/components/chat/ChatClient";
import type { ChatMessage, Conversation } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let conversations: Conversation[] = [];
  let activeId: string | null = null;
  let initialMessages: ChatMessage[] = [];

  if (user) {
    const { data: convs } = await supabase
      .from("conversations")
      .select("id, title, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(50);
    conversations = (convs ?? []) as Conversation[];

    // Seed the most recent conversation so the user lands in their last chat.
    if (conversations.length > 0) {
      activeId = conversations[0].id;
      const { data: msgs } = await supabase
        .from("chat_history")
        .select("role, content")
        .eq("user_id", user.id)
        .eq("conversation_id", activeId)
        .order("created_at", { ascending: true });
      initialMessages = (msgs ?? []) as ChatMessage[];
    }
  }

  return (
    <ChatClient
      initialConversations={conversations}
      initialActiveId={activeId}
      initialMessages={initialMessages}
    />
  );
}
