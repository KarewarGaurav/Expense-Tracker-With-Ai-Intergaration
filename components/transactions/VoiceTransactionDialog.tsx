"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Alert from "@mui/material/Alert";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import CircularProgress from "@mui/material/CircularProgress";
import Mic from "@mui/icons-material/Mic";
import MicOff from "@mui/icons-material/MicOff";
import GraphicEq from "@mui/icons-material/GraphicEq";
import { useUiStore } from "@/store/uiStore";
import { formatCurrency, formatDate } from "@/lib/utils/format";
import {
  createTransaction,
  parseVoiceTransactionAction,
} from "@/app/(dashboard)/transactions/actions";
import type {
  CategoryRow,
  ParsedVoiceTransaction,
  TransactionFormValues,
} from "@/lib/types";

// Minimal typings for the Web Speech API (not in standard DOM lib).
interface SpeechResultAlt {
  transcript: string;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<SpeechResultAlt>> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
}
declare global {
  interface Window {
    SpeechRecognition?: { new (): SpeechRecognitionLike };
    webkitSpeechRecognition?: { new (): SpeechRecognitionLike };
  }
}

type Phase =
  | "idle"
  | "listening"
  | "thinking"
  | "review"
  | "saving"
  | "unsupported";

interface Props {
  open: boolean;
  onClose: () => void;
  categories: CategoryRow[];
  onSaved: () => void;
  /** Hand parsed values to the parent to open the full form for editing. */
  onEditInForm: (defaults: Partial<TransactionFormValues>) => void;
}

/** Shown on screen as examples — never spoken aloud. */
const EXAMPLES = [
  "Add 360 for restaurant on 12 June 2026",
  "Spent 200 on Uber yesterday",
  "Got 5000 salary today",
];

export function VoiceTransactionDialog({
  open,
  onClose,
  categories,
  onSaved,
  onEditInForm,
}: Props) {
  const notify = useUiStore((s) => s.notify);
  const [phase, setPhase] = useState<Phase>("idle");
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [parsed, setParsed] = useState<ParsedVoiceTransaction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");

  const transcriptRef = useRef("");
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  const supported =
    typeof window !== "undefined" &&
    !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  const speak = useCallback((text: string): Promise<void> => {
    return new Promise((resolve) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        resolve();
        return;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      u.rate = 1;
      u.onend = () => resolve();
      u.onerror = () => resolve();
      window.speechSynthesis.speak(u);
    });
  }, []);

  const recognizeOnce = useCallback((): Promise<string> => {
    return new Promise((resolve, reject) => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        reject(new Error("unsupported"));
        return;
      }
      const rec = new SR();
      rec.lang = "en-IN";
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      let finalText = "";
      rec.onresult = (e) => {
        let combined = "";
        for (let i = 0; i < e.results.length; i++) {
          combined += e.results[i][0].transcript;
        }
        finalText = combined;
        setInterim(combined);
      };
      rec.onerror = (e) => reject(new Error(e.error || "speech-error"));
      rec.onend = () => {
        setInterim("");
        resolve(finalText.trim());
      };
      recRef.current = rec;
      rec.start();
    });
  }, []);

  const processText = useCallback(
    async (heard: string) => {
      const next = `${transcriptRef.current} ${heard}`.trim();
      transcriptRef.current = next;
      setTranscript(next);
      setPhase("thinking");
      setError(null);

      const result = await parseVoiceTransactionAction(next);
      if (result.error || !result.data) {
        setError(result.error ?? "Could not understand. Please try again.");
        setPhase("idle");
        return;
      }

      const p = result.data;
      setParsed(p);

      if (p.missing.length > 0) {
        const q = p.followUpQuestion ?? "Could you add the missing details?";
        setPhase("idle");
        await speak(q);
        // Auto-listen for the follow-up answer when speech is supported.
        if (supported) void listenTurn();
      } else {
        setPhase("review");
        await speak("Got it. Please check the details, then say save or tap save.");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [speak, supported],
  );

  const listenTurn = useCallback(async () => {
    setError(null);
    setPhase("listening");
    let heard = "";
    try {
      heard = await recognizeOnce();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg === "unsupported") {
        setPhase("unsupported");
        return;
      }
      setPhase("idle");
      if (msg === "no-speech") setError("I didn't hear anything. Tap the mic to try again.");
      else if (msg === "not-allowed")
        setError("Microphone access is blocked. Please allow it in your browser.");
      else setError("Sorry, I couldn't catch that. Tap the mic to try again.");
      return;
    }
    if (!heard) {
      setPhase("idle");
      setError("I didn't hear anything. Tap the mic and speak.");
      return;
    }
    await processText(heard);
  }, [recognizeOnce, processText]);

  // Reset and greet when the dialog opens; clean up on close.
  useEffect(() => {
    if (!open) return;
    setPhase(supported ? "idle" : "unsupported");
    setTranscript("");
    setInterim("");
    setParsed(null);
    setError(null);
    setTyped("");
    transcriptRef.current = "";
    // Start listening immediately. The example is shown on screen, NOT spoken.
    if (supported) {
      void listenTurn();
    }
    return () => {
      try {
        recRef.current?.abort();
      } catch {}
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function stopListening() {
    try {
      recRef.current?.stop();
    } catch {}
  }

  function startOver() {
    transcriptRef.current = "";
    setTranscript("");
    setParsed(null);
    setError(null);
    setPhase("idle");
    if (supported) void listenTurn();
  }

  function buildValues(p: ParsedVoiceTransaction): TransactionFormValues {
    const matched = p.category
      ? categories.find((c) => c.name.toLowerCase() === p.category!.toLowerCase())
      : undefined;
    return {
      amount: p.amount ?? 0,
      type: p.type,
      merchantName: p.merchantName ?? "",
      txnDate: p.date ?? new Date().toISOString().slice(0, 10),
      categoryId: matched?.id ?? null,
      notes: p.notes ?? "",
      paymentMethod: p.paymentMethod ?? "other",
      sourceType: "manual",
      invoiceNumber: "",
    };
  }

  async function handleSave() {
    if (!parsed) return;
    setPhase("saving");
    const result = await createTransaction(buildValues(parsed));
    if (result.error) {
      notify(result.error, "error");
      setPhase("review");
      return;
    }
    void speak("Saved!");
    notify("Transaction added", "success");
    onSaved();
    onClose();
  }

  function handleEditInForm() {
    if (!parsed) return;
    stopListening();
    onEditInForm(buildValues(parsed));
  }

  function submitTyped() {
    const t = typed.trim();
    if (!t) return;
    setTyped("");
    void processText(t);
  }

  const isBusy = phase === "thinking" || phase === "saving";
  const listening = phase === "listening";

  return (
    <Dialog open={open} onClose={isBusy ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add by voice</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2.5} sx={{ py: 1 }}>
          {error && <Alert severity="warning">{error}</Alert>}

          {phase !== "unsupported" && !transcript && (
            <Alert severity="info" icon={false}>
              <Typography variant="body2" fontWeight={600} gutterBottom>
                Try saying:
              </Typography>
              <Stack spacing={0.25} sx={{ mb: 0.5 }}>
                {EXAMPLES.map((ex) => (
                  <Typography key={ex} variant="body2">
                    “{ex}”
                  </Typography>
                ))}
              </Stack>
              <Typography variant="caption" color="text.secondary">
                You can skip details — I&apos;ll ask for anything missing (amount,
                category, date).
              </Typography>
            </Alert>
          )}

          {phase === "unsupported" ? (
            <Alert severity="info">
              Voice isn&apos;t supported in this browser. Type your transaction
              below instead (e.g. &quot;Add 360 for restaurant on 12 June 2026&quot;).
            </Alert>
          ) : (
            <Stack alignItems="center" spacing={1.5}>
              <Box
                onClick={() => {
                  if (listening) stopListening();
                  else if (!isBusy) void listenTurn();
                }}
                sx={{
                  width: 96,
                  height: 96,
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  cursor: isBusy ? "default" : "pointer",
                  color: "#fff",
                  background: listening
                    ? "linear-gradient(135deg, #ef4444, #dc2626)"
                    : "linear-gradient(135deg, #4f46e5, #7c3aed)",
                  boxShadow: listening
                    ? "0 0 0 0 rgba(239,68,68,0.6)"
                    : "0 8px 24px -8px rgba(79,70,229,0.8)",
                  animation: listening ? "pulse 1.4s infinite" : "none",
                  "@keyframes pulse": {
                    "0%": { boxShadow: "0 0 0 0 rgba(239,68,68,0.5)" },
                    "70%": { boxShadow: "0 0 0 18px rgba(239,68,68,0)" },
                    "100%": { boxShadow: "0 0 0 0 rgba(239,68,68,0)" },
                  },
                }}
              >
                {isBusy ? (
                  <CircularProgress size={32} sx={{ color: "#fff" }} />
                ) : listening ? (
                  <GraphicEq sx={{ fontSize: 40 }} />
                ) : (
                  <Mic sx={{ fontSize: 40 }} />
                )}
              </Box>
              <Typography variant="body2" color="text.secondary" textAlign="center">
                {phase === "thinking"
                  ? "Understanding…"
                  : phase === "saving"
                    ? "Saving…"
                    : listening
                      ? "Listening… tap to stop"
                      : phase === "review"
                        ? "Tap the mic to add or correct details"
                        : "Tap the mic and speak"}
              </Typography>
              {(interim || (listening && !interim)) && (
                <Typography variant="body2" sx={{ fontStyle: "italic" }}>
                  {interim || "…"}
                </Typography>
              )}
            </Stack>
          )}

          {transcript && (
            <Box>
              <Typography variant="caption" color="text.secondary">
                You said
              </Typography>
              <Typography variant="body2">&ldquo;{transcript}&rdquo;</Typography>
            </Box>
          )}

          {parsed && (
            <>
              <Divider />
              <Stack spacing={1}>
                <Typography variant="subtitle2">Details so far</Typography>
                <Field
                  label="Amount"
                  value={parsed.amount != null ? formatCurrency(parsed.amount) : null}
                />
                <Field
                  label="Category"
                  value={parsed.category}
                />
                <Field
                  label="Date"
                  value={parsed.date ? formatDate(parsed.date) : null}
                />
                <Field label="Type" value={parsed.type} />
                {parsed.merchantName && (
                  <Field label="Merchant" value={parsed.merchantName} />
                )}
                {parsed.paymentMethod && (
                  <Field label="Payment" value={parsed.paymentMethod.toUpperCase()} />
                )}
              </Stack>
              {parsed.missing.length > 0 && (
                <Alert severity="info">
                  {parsed.followUpQuestion ?? "Please add the missing details."}
                </Alert>
              )}
            </>
          )}

          {phase === "unsupported" && (
            <Stack direction="row" spacing={1}>
              <TextField
                fullWidth
                size="small"
                placeholder="Add 360 for restaurant on 12 June 2026"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitTyped();
                  }
                }}
              />
              <Button variant="contained" onClick={submitTyped} disabled={!typed.trim()}>
                Send
              </Button>
            </Stack>
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2, flexWrap: "wrap", gap: 1 }}>
        <Button onClick={onClose} disabled={isBusy} startIcon={<MicOff />}>
          Cancel
        </Button>
        {parsed && (
          <Button onClick={startOver} disabled={isBusy}>
            Start over
          </Button>
        )}
        {parsed && parsed.missing.length === 0 && (
          <>
            <Button onClick={handleEditInForm} disabled={isBusy}>
              Edit in form
            </Button>
            <Button
              variant="contained"
              onClick={handleSave}
              disabled={isBusy}
            >
              {phase === "saving" ? "Saving…" : "Save"}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <Stack direction="row" justifyContent="space-between" alignItems="center">
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      {value ? (
        <Typography variant="body2" fontWeight={600}>
          {value}
        </Typography>
      ) : (
        <Chip label="missing" size="small" color="warning" variant="outlined" />
      )}
    </Stack>
  );
}
