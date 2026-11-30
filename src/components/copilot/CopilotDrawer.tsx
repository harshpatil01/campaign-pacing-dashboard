import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { SendHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  QUESTION_MAX_CHARS,
  QUICK_PROMPTS,
  SESSION_QUESTION_LIMIT,
  answerToTurnText,
  recentHistory,
  type CopilotAnswer,
  type CopilotTurn,
} from "@/lib/copilot";
import { askCopilot } from "@/lib/copilot.functions";

import { CopilotAnswerView } from "./CopilotAnswerView";
import { useSessionQuota } from "./use-session-quota";

type NewMessage =
  | { kind: "question"; text: string }
  | { kind: "answer"; answer: CopilotAnswer }
  | { kind: "error"; text: string; question: string };

type Message = NewMessage & { id: number };

function toTurns(messages: Message[]): CopilotTurn[] {
  return messages.flatMap((message): CopilotTurn[] => {
    if (message.kind === "question") return [{ role: "user", content: message.text }];
    if (message.kind === "answer") return [{ role: "assistant", content: answerToTurnText(message.answer) }];
    return [];
  });
}

export function CopilotDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const ask = useServerFn(askCopilot);
  const { left, consume } = useSessionQuota();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const nextId = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);

  const push = (message: NewMessage) =>
    setMessages((current) => [...current, { ...message, id: nextId.current++ }]);

  const mutation = useMutation({
    mutationFn: (input: { question: string; history: CopilotTurn[] }) => ask({ data: input }),
    onSuccess: (result, input) => {
      if (result.ok) {
        consume();
        push({ kind: "answer", answer: result.answer });
      } else {
        push({ kind: "error", text: result.error, question: input.question });
      }
    },
    onError: (_error, input) =>
      push({ kind: "error", text: "That question couldn't be sent. Try again.", question: input.question }),
  });

  const limitReached = left === 0;
  const lastMessageId = messages.at(-1)?.id;
  const busy = mutation.isPending;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, busy]);

  const send = (text: string, { retry = false } = {}) => {
    const question = text.trim().slice(0, QUESTION_MAX_CHARS);
    if (!question || busy || limitReached) return;
    // History is everything before this question; a retry drops the failed attempt first.
    const base = retry ? messages.filter((message) => message.kind !== "error") : messages;
    const history = recentHistory(toTurns(retry ? base.slice(0, -1) : base));
    if (retry) setMessages(base);
    else push({ kind: "question", text: question });
    setDraft("");
    mutation.mutate({ question, history });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(draft);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      send(draft);
    }
  };

  const openCampaign = (campaignId: string) => {
    onOpenChange(false);
    navigate({ to: "/", search: (prev) => ({ ...prev, campaign: campaignId }) });
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="space-y-1 border-b border-border bg-card px-4 py-4 pr-12 text-left">
          <SheetTitle className="text-base font-semibold text-foreground">Ops Copilot</SheetTitle>
          <SheetDescription className="text-xs">
            Ask about today's pacing data. Answers are checked against the data before they are shown.
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
          {messages.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Pick a suggestion below or type your own question. Follow-ups use the last few messages.
            </p>
          )}
          {messages.map((message) => {
            if (message.kind === "question") {
              return (
                <div key={message.id} className="flex justify-end">
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-md bg-primary px-3 py-2 text-sm text-primary-foreground">
                    {message.text}
                  </p>
                </div>
              );
            }
            if (message.kind === "answer") {
              return <CopilotAnswerView key={message.id} answer={message.answer} onOpenCampaign={openCampaign} />;
            }
            return (
              <div key={message.id} role="alert" className="rounded-md border border-status-risk/40 bg-status-risk-soft px-3 py-2.5">
                <p className="text-sm text-status-risk">{message.text}</p>
                {!limitReached && message.id === lastMessageId && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => send(message.question, { retry: true })}
                    className="mt-1.5 text-xs font-medium text-foreground underline underline-offset-4 disabled:opacity-50"
                  >
                    Try again
                  </button>
                )}
              </div>
            );
          })}
          {busy && (
            <div role="status" className="space-y-2">
              <p className="text-xs text-muted-foreground">Checking today's pacing data…</p>
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-16 w-full" />
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="space-y-2.5 border-t border-border bg-card px-4 py-3">
          <div className="flex flex-wrap gap-1.5" aria-label="Suggested questions">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={busy || limitReached}
                onClick={() => send(prompt)}
                className="rounded-full border border-border bg-background px-2.5 py-1 text-left text-xs text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={onSubmit} className="space-y-1.5">
            <div className="flex items-end gap-2">
              <Textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value.slice(0, QUESTION_MAX_CHARS))}
                onKeyDown={onKeyDown}
                maxLength={QUESTION_MAX_CHARS}
                rows={2}
                disabled={limitReached}
                placeholder={limitReached ? "Question limit reached" : "Ask about today's campaigns"}
                aria-label="Your question"
                className="min-h-[52px] resize-none bg-background"
              />
              <Button type="submit" size="icon" disabled={busy || limitReached || draft.trim() === ""} aria-label="Send question">
                <SendHorizontal />
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span>
                {limitReached
                  ? `You've used all ${SESSION_QUESTION_LIMIT} questions for this browser session.`
                  : `${left} of ${SESSION_QUESTION_LIMIT} questions left`}
              </span>
              <span className="tabular-nums">
                {draft.length}/{QUESTION_MAX_CHARS}
              </span>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
