import { NextRequest, NextResponse } from "next/server";
import { format, startOfMonth, subMonths } from "date-fns";
import { getAuthenticatedUser } from "@/lib/supabase/auth";
import { TRANSACTION_SELECT } from "@/lib/data/queries";
import { answerFinanceQuestion } from "@/lib/gemini/chat";
import { buildAssistantContext } from "@/lib/finance/context";
import type { ChatMessage, TransactionWithCategory } from "@/lib/types";

/**
 * AI Financial Assistant endpoint. Retrieves the user's transactions (income
 * and expense), builds a rich structured context — including a deterministic
 * Financial Health Score, month-over-month deltas, savings opportunities and a
 * curated news feed — and asks Gemini to answer strictly from it.
 */
/** Derive a short conversation title from the first user message. */
function deriveTitle(message: string): string {
  const clean = message.replace(/\s+/g, " ").trim();
  return clean.length > 60 ? `${clean.slice(0, 60)}…` : clean || "New chat";
}

export async function POST(req: NextRequest) {
  const { supabase, user } = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      message?: string;
      history?: ChatMessage[];
      conversationId?: string | null;
    };
    const message = body.message?.trim();
    if (!message) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }
    const history = Array.isArray(body.history) ? body.history : [];

    const now = new Date();
    const rangeStart = format(startOfMonth(subMonths(now, 5)), "yyyy-MM-dd");
    const today = format(now, "yyyy-MM-dd");

    const { data, error } = await supabase
      .from("transactions")
      .select(TRANSACTION_SELECT)
      .eq("user_id", user.id)
      .gte("txn_date", rangeStart)
      .lte("txn_date", today)
      .order("txn_date", { ascending: false });

    if (error) throw new Error(error.message);
    const txns = (data ?? []) as unknown as TransactionWithCategory[];

    const context = buildAssistantContext(txns, message);

    const answer = await answerFinanceQuestion(
      message,
      JSON.stringify(context),
      history,
      "INR",
    );

    // Resolve the conversation thread: reuse the supplied one or create a new
    // thread titled from the first message.
    let conversationId = body.conversationId ?? null;
    let title = "";

    if (conversationId) {
      // Verify ownership and bump recency.
      const { data: conv } = await supabase
        .from("conversations")
        .select("id, title")
        .eq("id", conversationId)
        .eq("user_id", user.id)
        .single();
      if (!conv) conversationId = null;
      else {
        title = conv.title;
        await supabase
          .from("conversations")
          .update({ updated_at: new Date().toISOString() })
          .eq("id", conversationId);
      }
    }

    if (!conversationId) {
      title = deriveTitle(message);
      const { data: created, error: convError } = await supabase
        .from("conversations")
        .insert({ user_id: user.id, title })
        .select("id")
        .single();
      if (convError) throw new Error(convError.message);
      conversationId = created.id;
    }

    await supabase.from("chat_history").insert([
      { user_id: user.id, conversation_id: conversationId, role: "user", content: message },
      { user_id: user.id, conversation_id: conversationId, role: "assistant", content: answer },
    ]);

    return NextResponse.json({ answer, conversationId, title });
  } catch (e) {
    console.error("[/api/chat] error:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to answer" },
      { status: 500 },
    );
  }
}
