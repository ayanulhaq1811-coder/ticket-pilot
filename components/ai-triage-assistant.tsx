"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  ArrowUpRight,
  Bot,
  CircleExclamationPoint,
  LoaderCircle,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import Markdown, { type Components } from "react-markdown";

import { getApiErrorMessage } from "@/lib/ticket-display";

type ChatRole = "user" | "assistant";

interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
}

interface ChatHistoryItem {
  role: ChatRole;
  content: string;
}

interface ChatRequest {
  message: string;
  history: ChatHistoryItem[];
}

const STARTER_PROMPTS = [
  "Summarize urgent tickets",
  "What needs attention first?",
  "Draft a reply for the latest ticket",
] as const;

const MAX_MESSAGE_LENGTH = 4_000;
const FALLBACK_ERROR = "The assistant couldn’t respond. Please try again.";

function parseReply(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }

  const reply = (payload as { reply?: unknown }).reply;
  if (typeof reply !== "string") {
    return null;
  }

  const trimmed = reply.trim();
  return trimmed ? trimmed : null;
}

// Lets the shared `code` renderer tell fenced/indented blocks apart from inline
// code, since react-markdown renders both through the same component.
const InsideCodeBlock = createContext(false);

const MARKDOWN_HEADING_CLASS =
  "mt-3 mb-1 text-[13px] font-semibold leading-snug text-slate-900 first:mt-0 last:mb-0";

function MarkdownPre({ children }: ComponentProps<"pre">) {
  return (
    <InsideCodeBlock.Provider value={true}>
      <pre className="my-2 overflow-x-auto rounded-lg bg-slate-900 px-3.5 py-3 font-mono text-xs leading-5 text-slate-100 first:mt-0 last:mb-0">
        {children}
      </pre>
    </InsideCodeBlock.Provider>
  );
}

function MarkdownCode({ children, className }: ComponentProps<"code">) {
  const isCodeBlock = useContext(InsideCodeBlock);

  if (isCodeBlock) {
    return <code className={className}>{children}</code>;
  }

  return (
    <code className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[12px] text-indigo-700">
      {children}
    </code>
  );
}

const MARKDOWN_COMPONENTS: Components = {
  p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0">{children}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold text-slate-900">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-indigo-600 underline decoration-indigo-300 underline-offset-2 transition-colors hover:text-indigo-700"
    >
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul className="my-1.5 list-disc space-y-1 pl-4 marker:text-slate-400 first:mt-0 last:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-1.5 list-decimal space-y-1 pl-4 marker:text-slate-400 first:mt-0 last:mb-0">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-0.5">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="my-2 border-l-2 border-indigo-200 pl-3 text-slate-600 first:mt-0 last:mb-0">
      {children}
    </blockquote>
  ),
  h1: ({ children }) => (
    <h1 className={MARKDOWN_HEADING_CLASS}>{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 className={MARKDOWN_HEADING_CLASS}>{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className={MARKDOWN_HEADING_CLASS}>{children}</h3>
  ),
  h4: ({ children }) => (
    <h4 className={MARKDOWN_HEADING_CLASS}>{children}</h4>
  ),
  h5: ({ children }) => (
    <h5 className={MARKDOWN_HEADING_CLASS}>{children}</h5>
  ),
  h6: ({ children }) => (
    <h6 className={MARKDOWN_HEADING_CLASS}>{children}</h6>
  ),
  hr: () => <hr className="my-3 border-slate-200" />,
  pre: MarkdownPre,
  code: MarkdownCode,
};

interface AssistantPanelProps {
  variant: "docked" | "drawer";
  headingId: string;
  messages: ChatMessage[];
  draft: string;
  isSending: boolean;
  error: string | null;
  onDraftChange: (value: string) => void;
  onSend: (text: string, clearDraft?: boolean) => void;
  onRetry: () => void;
  onClear: () => void;
  onClose?: () => void;
}

function AssistantPanel({
  variant,
  headingId,
  messages,
  draft,
  isSending,
  error,
  onDraftChange,
  onSend,
  onRetry,
  onClear,
  onClose,
}: AssistantPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) {
      return;
    }
    container.scrollTop = container.scrollHeight;
  }, [messages, isSending, error]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) {
      return;
    }
    onSend(draft, true);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }
    if (event.nativeEvent.isComposing) {
      return;
    }
    event.preventDefault();
    if (isSending) {
      return;
    }
    onSend(draft, true);
  }

  const canClear = messages.length > 0 || Boolean(error);

  return (
    <>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-sm shadow-violet-500/20">
            <Sparkles className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id={headingId}
              className="truncate text-sm font-semibold tracking-tight text-slate-900"
            >
              Triage Assistant
            </h2>
            <p className="truncate text-[11px] font-medium text-slate-400">
              Context-aware · Live queue
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onClear}
            disabled={!canClear}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            Clear chat
          </button>
          {variant === "drawer" && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Assistant"
              className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50/60 px-4 py-4 sm:px-5"
      >
        {messages.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center py-4 text-center">
            <div className="relative">
              <div
                className="absolute inset-0 -z-10 rounded-full bg-indigo-200/50 blur-2xl"
                aria-hidden="true"
              />
              <div className="flex size-12 items-center justify-center rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 text-indigo-500 shadow-sm">
                <Bot className="size-5" strokeWidth={1.9} aria-hidden="true" />
              </div>
            </div>
            <h3 className="mt-3.5 text-sm font-semibold text-slate-900">
              Ask about your live queue
            </h3>
            <p className="mt-1 max-w-[280px] text-[13px] leading-relaxed text-slate-500">
              Summarize urgent issues, spot what needs attention, or draft a
              customer reply.
            </p>
            <div className="mt-4 flex w-full max-w-[320px] flex-col gap-2">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  disabled={isSending}
                  className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-medium text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="flex items-center gap-2.5">
                    <Sparkles
                      className="size-3.5 shrink-0 text-indigo-400"
                      aria-hidden="true"
                    />
                    {prompt}
                  </span>
                  <ArrowUpRight
                    className="size-3.5 shrink-0 text-slate-300 transition-colors group-hover:text-indigo-500"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {messages.map((message) =>
              message.role === "user" ? (
                <li key={message.id} className="flex justify-end">
                  <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-md bg-indigo-600 px-3.5 py-2.5 text-[13px] leading-relaxed text-white shadow-sm shadow-indigo-600/20">
                    <span className="sr-only">You: </span>
                    {message.content}
                  </div>
                </li>
              ) : (
                <li key={message.id} className="flex items-start gap-2">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/20">
                    <Bot className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 max-w-[85%] break-words rounded-2xl rounded-tl-md border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                    <span className="sr-only">Assistant: </span>
                    <Markdown components={MARKDOWN_COMPONENTS}>
                      {message.content}
                    </Markdown>
                  </div>
                </li>
              ),
            )}
          </ul>
        )}

        {isSending ? (
          <div className="mt-3 flex items-start gap-2" role="status">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm shadow-indigo-500/20">
              <Bot className="size-3.5" aria-hidden="true" />
            </span>
            <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <span
                className="size-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.3s] motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span
                className="size-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:-0.15s] motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span
                className="size-1.5 animate-bounce rounded-full bg-indigo-400 motion-reduce:animate-none"
                aria-hidden="true"
              />
              <span className="sr-only">Assistant is thinking…</span>
            </div>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700"
          >
            <div className="flex items-start gap-2">
              <CircleExclamationPoint
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="font-semibold">Couldn’t get a response</p>
                <p className="mt-0.5 break-words leading-relaxed">{error}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetry}
              disabled={isSending}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`size-3.5 ${isSending ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Retry
            </button>
          </div>
        ) : null}
      </div>

      <div className="border-t border-slate-100 bg-white p-3.5 sm:p-4">
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-1.5 pl-3.5 transition-all focus-within:border-indigo-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10"
        >
          <textarea
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="Ask about your ticket queue…"
            aria-label="Message the Triage Assistant"
            className="field-sizing-content max-h-32 min-h-[38px] w-full flex-1 resize-none bg-transparent py-2 text-[13px] leading-relaxed text-slate-900 outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={isSending || !draft.trim()}
            aria-label={isSending ? "Sending message" : "Send message"}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 transition-all hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:active:scale-100"
          >
            {isSending ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="size-4" aria-hidden="true" />
            )}
          </button>
        </form>
        <p className="mt-2 text-center text-[11px] text-slate-400">
          Enter to send · Shift+Enter for a new line
        </p>
      </div>
    </>
  );
}

export function AiTriageAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingRequest, setPendingRequest] = useState<ChatRequest | null>(
    null,
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const messageIdRef = useRef(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasDrawerOpenRef = useRef(false);
  const desktopHeadingId = useId();
  const drawerHeadingId = useId();

  useEffect(() => {
    return () => {
      const controller = abortRef.current;
      abortRef.current = null;
      controller?.abort();
    };
  }, []);

  // Lock background scroll and close the drawer on Escape or desktop resize.
  useEffect(() => {
    if (!isDrawerOpen) {
      return;
    }

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleDesktopChange = () => {
      if (desktopQuery.matches) {
        setIsDrawerOpen(false);
      }
    };
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsDrawerOpen(false);
      }
    };

    desktopQuery.addEventListener("change", handleDesktopChange);
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      desktopQuery.removeEventListener("change", handleDesktopChange);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isDrawerOpen]);

  // Return focus to the floating trigger after the drawer closes.
  useEffect(() => {
    if (wasDrawerOpenRef.current && !isDrawerOpen) {
      triggerRef.current?.focus();
    }
    wasDrawerOpenRef.current = isDrawerOpen;
  }, [isDrawerOpen]);

  function createMessageId(role: ChatRole): string {
    messageIdRef.current += 1;
    return `${role}-${messageIdRef.current}`;
  }

  async function runChatRequest(
    request: ChatRequest,
    appendUserMessage: boolean,
  ) {
    const previousController = abortRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    previousController?.abort();

    setIsSending(true);
    setError(null);
    setPendingRequest(null);

    if (appendUserMessage) {
      const userMessage: ChatMessage = {
        id: createMessageId("user"),
        role: "user",
        content: request.message,
      };
      setMessages((previous) => [...previous, userMessage]);
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: request.message,
          history: request.history,
        }),
        signal: controller.signal,
      });
      const payload: unknown = await response.json().catch(() => null);

      if (controller.signal.aborted) {
        return;
      }

      if (!response.ok) {
        throw new Error(getApiErrorMessage(payload, FALLBACK_ERROR));
      }

      const reply = parseReply(payload);
      if (!reply) {
        throw new Error(
          "The assistant returned an unexpected response. Please try again.",
        );
      }

      const assistantMessage: ChatMessage = {
        id: createMessageId("assistant"),
        role: "assistant",
        content: reply,
      };
      setMessages((previous) => [...previous, assistantMessage]);
      setPendingRequest(null);
    } catch (caughtError) {
      if (controller.signal.aborted) {
        return;
      }

      const message =
        caughtError instanceof TypeError
          ? "Couldn’t reach the AI service. Check your connection and try again."
          : caughtError instanceof Error && caughtError.message
            ? caughtError.message
            : FALLBACK_ERROR;
      setError(message);
      setPendingRequest(request);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsSending(false);
      }
    }
  }

  function handleSend(text: string, clearDraft = false) {
    if (isSending) {
      return;
    }

    const message = text.trim();
    if (!message) {
      return;
    }

    const history: ChatHistoryItem[] = messages.map((item) => ({
      role: item.role,
      content: item.content,
    }));
    const request: ChatRequest = { message, history };

    if (clearDraft) {
      setDraft("");
    }
    void runChatRequest(request, true);
  }

  function handleRetry() {
    if (isSending || !pendingRequest) {
      return;
    }
    void runChatRequest(pendingRequest, false);
  }

  function handleClearChat() {
    const controller = abortRef.current;
    abortRef.current = null;
    controller?.abort();

    setMessages([]);
    setDraft("");
    setError(null);
    setPendingRequest(null);
    setIsSending(false);
  }

  return (
    <>
      {/* Zone 3: Docked AI Triage Assistant (desktop) */}
      <aside
        aria-labelledby={desktopHeadingId}
        data-zone="assistant-slot"
        className="hidden lg:sticky lg:top-[88px] lg:flex lg:h-[calc(100vh-112px)] lg:w-[32%] lg:min-w-[320px] lg:max-w-[440px] lg:shrink-0 lg:flex-col lg:overflow-hidden lg:rounded-2xl lg:border lg:border-slate-200/80 lg:bg-white lg:shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <AssistantPanel
          variant="docked"
          headingId={desktopHeadingId}
          messages={messages}
          draft={draft}
          isSending={isSending}
          error={error}
          onDraftChange={setDraft}
          onSend={handleSend}
          onRetry={handleRetry}
          onClear={handleClearChat}
        />
      </aside>

      {/* Mobile trigger */}
      {!isDrawerOpen ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          className="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-95 lg:hidden"
        >
          <Sparkles className="size-4" aria-hidden="true" />
          AI Assistant
        </button>
      ) : null}

      {/* Mobile slide-over drawer */}
      {isDrawerOpen ? (
        <div
          className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px] lg:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsDrawerOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={drawerHeadingId}
            className="animate-drawer-in flex h-full w-full max-w-[420px] flex-col overflow-hidden bg-white shadow-2xl shadow-slate-950/20"
          >
            <AssistantPanel
              variant="drawer"
              headingId={drawerHeadingId}
              messages={messages}
              draft={draft}
              isSending={isSending}
              error={error}
              onDraftChange={setDraft}
              onSend={handleSend}
              onRetry={handleRetry}
              onClear={handleClearChat}
              onClose={() => setIsDrawerOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
