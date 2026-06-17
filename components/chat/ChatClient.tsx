"use client";

import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import IconButton from "@mui/material/IconButton";
import Chip from "@mui/material/Chip";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import CircularProgress from "@mui/material/CircularProgress";
import Send from "@mui/icons-material/Send";
import Menu from "@mui/icons-material/Menu";
import AutoAwesome from "@mui/icons-material/AutoAwesome";
import QueryStats from "@mui/icons-material/QueryStats";
import Savings from "@mui/icons-material/Savings";
import AccountBalance from "@mui/icons-material/AccountBalance";
import HealthAndSafety from "@mui/icons-material/HealthAndSafety";
import School from "@mui/icons-material/School";
import Newspaper from "@mui/icons-material/Newspaper";
import type { SvgIconComponent } from "@mui/icons-material";
import { PageHeader } from "@/components/common/PageHeader";
import { FormattedMessage } from "./FormattedMessage";
import { ConversationSidebar } from "./ConversationSidebar";
import { useUiStore } from "@/store/uiStore";
import type { ChatMessage, Conversation } from "@/lib/types";

interface Capability {
  label: string;
  icon: SvgIconComponent;
  color: string;
  prompts: string[];
}

const CAPABILITIES: Capability[] = [
  {
    label: "Analyze",
    icon: QueryStats,
    color: "#4f46e5",
    prompts: [
      "How much did I spend this month?",
      "What is my biggest expense category?",
      "Compare my spending with last month",
      "Which merchant do I spend the most on?",
    ],
  },
  {
    label: "Save",
    icon: Savings,
    color: "#16a34a",
    prompts: [
      "Where can I save money?",
      "Suggest ways to cut my food spending",
      "Find unnecessary expenses",
    ],
  },
  {
    label: "Budget",
    icon: AccountBalance,
    color: "#0ea5e9",
    prompts: [
      "Help me create a monthly budget",
      "Recommend category spending limits",
      "Am I overspending anywhere?",
    ],
  },
  {
    label: "Health Score",
    icon: HealthAndSafety,
    color: "#d97706",
    prompts: [
      "What is my financial health score?",
      "How can I improve my financial health?",
    ],
  },
  {
    label: "Learn",
    icon: School,
    color: "#8b5cf6",
    prompts: [
      "What is an emergency fund?",
      "Explain compound interest simply",
      "What is a credit score?",
      "How does SIP work?",
    ],
  },
  {
    label: "News",
    icon: Newspaper,
    color: "#ec4899",
    prompts: [
      "Any important finance updates?",
      "Tell me about RBI repo rate",
      "What's new with UPI?",
    ],
  },
];

const MAX_PROMPTS = Math.max(...CAPABILITIES.map((c) => c.prompts.length));

interface Props {
  initialConversations: Conversation[];
  initialActiveId: string | null;
  initialMessages: ChatMessage[];
}

export function ChatClient({
  initialConversations,
  initialActiveId,
  initialMessages,
}: Props) {
  const notify = useUiStore((s) => s.notify);
  const [conversations, setConversations] =
    useState<Conversation[]>(initialConversations);
  const [activeId, setActiveId] = useState<string | null>(initialActiveId);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [activeCap, setActiveCap] = useState<Capability>(CAPABILITIES[0]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function newChat() {
    setActiveId(null);
    setMessages([]);
    setDrawerOpen(false);
  }

  async function selectConversation(id: string) {
    setDrawerOpen(false);
    if (id === activeId) return;
    setActiveId(id);
    setSwitching(true);
    try {
      const res = await fetch(`/api/chat/conversations/${id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed");
      setMessages(json.messages ?? []);
    } catch {
      notify("Failed to load conversation", "error");
      setMessages([]);
    } finally {
      setSwitching(false);
    }
  }

  async function deleteConversation(id: string) {
    const prev = conversations;
    setConversations((cs) => cs.filter((c) => c.id !== id));
    if (id === activeId) {
      setActiveId(null);
      setMessages([]);
    }
    try {
      const res = await fetch(`/api/chat/conversations/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
    } catch {
      setConversations(prev);
      notify("Failed to delete conversation", "error");
    }
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || loading) return;

    const history = messages.slice(-6);
    setMessages((m) => [...m, { role: "user", content: message }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history, conversationId: activeId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed");
      setMessages((m) => [...m, { role: "assistant", content: json.answer }]);

      const cid = json.conversationId as string;
      const title = (json.title as string) || "New chat";
      const now = new Date().toISOString();
      setActiveId(cid);
      setConversations((cs) => {
        const existing = cs.find((c) => c.id === cid);
        if (existing) {
          return [
            { ...existing, updated_at: now },
            ...cs.filter((c) => c.id !== cid),
          ];
        }
        return [{ id: cid, title, updated_at: now }, ...cs];
      });
    } catch (e) {
      notify(e instanceof Error ? e.message : "Failed to get response", "error");
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: "Sorry, I ran into an issue. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const isEmpty = messages.length === 0;

  const sidebar = (
    <ConversationSidebar
      conversations={conversations}
      activeId={activeId}
      onSelect={selectConversation}
      onNew={newChat}
      onDelete={deleteConversation}
    />
  );

  return (
    <>
      <PageHeader
        title="Financial Assistant"
        subtitle="Analyze spending, save money, budget, check your health score, learn, and read curated finance news."
        action={
          <Button
            variant="outlined"
            startIcon={<Menu />}
            onClick={() => setDrawerOpen(true)}
            sx={{ display: { md: "none" } }}
          >
            Chats
          </Button>
        }
      />

      <Box
        sx={{
          display: "flex",
          gap: 2,
          height: "calc(100vh - 220px)",
          minHeight: 480,
        }}
      >
        <Card
          sx={{
            display: { xs: "none", md: "flex" },
            flexDirection: "column",
            width: 270,
            flexShrink: 0,
          }}
        >
          {sidebar}
        </Card>

        <Drawer
          anchor="left"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
        >
          <Box sx={{ width: 280, height: "100%" }}>{sidebar}</Box>
        </Drawer>

        <Card
          sx={{
            flexGrow: 1,
            minWidth: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Box sx={{ flexGrow: 1, overflowY: "auto", p: { xs: 2, sm: 3 } }}>
            {switching ? (
              <Stack alignItems="center" justifyContent="center" sx={{ height: "100%" }}>
                <CircularProgress size={26} />
              </Stack>
            ) : isEmpty ? (
              <Stack spacing={3} sx={{ maxWidth: 720, mx: "auto", py: 2 }}>
                <Stack alignItems="center" spacing={1} sx={{ textAlign: "center" }}>
                  <Avatar sx={{ bgcolor: "primary.main", width: 52, height: 52 }}>
                    <AutoAwesome />
                  </Avatar>
                  <Typography variant="h6">Your AI Financial Assistant</Typography>
                  <Typography color="text.secondary">
                    Pick a topic, then tap a question — or just type your own.
                  </Typography>
                </Stack>

                <Box
                  sx={{
                    display: "flex",
                    flexWrap: "nowrap",
                    gap: 1,
                    overflowX: "auto",
                    px: 0.5,
                    py: 0.5,
                    scrollbarWidth: "none",
                    msOverflowStyle: "none",
                    WebkitOverflowScrolling: "touch",
                    "&::-webkit-scrollbar": { display: "none" },
                  }}
                >
                  {CAPABILITIES.map((cap) => {
                    const active = cap.label === activeCap.label;
                    return (
                      <Chip
                        key={cap.label}
                        icon={<cap.icon style={{ fontSize: 18 }} />}
                        label={cap.label}
                        onClick={() => setActiveCap(cap)}
                        variant={active ? "filled" : "outlined"}
                        sx={{
                          flexShrink: 0,
                          fontWeight: 600,
                          ...(active && {
                            bgcolor: cap.color,
                            color: "#fff",
                            "& .MuiChip-icon": { color: "#fff" },
                          }),
                        }}
                      />
                    );
                  })}
                </Box>

                <Stack
                  spacing={1}
                  sx={{
                    minHeight: MAX_PROMPTS * 52 + (MAX_PROMPTS - 1) * 8,
                    justifyContent: "flex-start",
                  }}
                >
                  {activeCap.prompts.map((p) => (
                    <Box
                      key={p}
                      onClick={() => send(p)}
                      sx={{
                        px: 2,
                        py: 1.25,
                        borderRadius: 2,
                        border: "1px solid",
                        borderColor: "divider",
                        cursor: "pointer",
                        bgcolor: "background.paper",
                        transition: "border-color 0.15s",
                        "&:hover": { borderColor: activeCap.color },
                      }}
                    >
                      <Typography variant="body2">{p}</Typography>
                    </Box>
                  ))}
                </Stack>
              </Stack>
            ) : (
              <Stack spacing={2}>
                {messages.map((m, i) => (
                  <Stack
                    key={i}
                    direction="row"
                    spacing={1.5}
                    justifyContent={m.role === "user" ? "flex-end" : "flex-start"}
                  >
                    {m.role === "assistant" && (
                      <Avatar sx={{ bgcolor: "primary.main", width: 32, height: 32 }}>
                        <AutoAwesome sx={{ fontSize: 18 }} />
                      </Avatar>
                    )}
                    <Box
                      sx={{
                        maxWidth: "80%",
                        px: 2,
                        py: 1.25,
                        borderRadius: 2,
                        bgcolor:
                          m.role === "user" ? "primary.main" : "background.default",
                        color:
                          m.role === "user"
                            ? "primary.contrastText"
                            : "text.primary",
                        border: m.role === "user" ? "none" : "1px solid",
                        borderColor: "divider",
                      }}
                    >
                      {m.role === "user" ? (
                        <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
                          {m.content}
                        </Typography>
                      ) : (
                        <FormattedMessage content={m.content} />
                      )}
                    </Box>
                  </Stack>
                ))}
                {loading && (
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar sx={{ bgcolor: "primary.main", width: 32, height: 32 }}>
                      <AutoAwesome sx={{ fontSize: 18 }} />
                    </Avatar>
                    <CircularProgress size={18} />
                  </Stack>
                )}
                <div ref={endRef} />
              </Stack>
            )}
          </Box>

          <Box
            sx={{
              p: { xs: 1.5, sm: 2 },
              borderTop: "1px solid",
              borderColor: "divider",
            }}
          >
            <Stack direction="row" spacing={1}>
              <TextField
                fullWidth
                placeholder="Ask about spending, savings, budgeting, your health score, or finance concepts…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
                disabled={loading}
              />
              <IconButton
                color="primary"
                onClick={() => send(input)}
                disabled={loading || !input.trim()}
                sx={{
                  bgcolor: "primary.main",
                  color: "#fff",
                  "&:hover": { bgcolor: "primary.dark" },
                }}
              >
                <Send />
              </IconButton>
            </Stack>
          </Box>
        </Card>
      </Box>
    </>
  );
}
