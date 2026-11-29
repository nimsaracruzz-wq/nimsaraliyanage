import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Loader2, Mail, MessageCircle, Send } from "lucide-react";

export type OrderChatMessageItem = {
  id: string;
  senderRole: "CUSTOMER" | "ADMIN";
  senderName: string;
  body: string;
  createdAt: string;
};

function formatMessageTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function OrderChatPanel({
  orderNumber,
  viewerRole,
  messages,
  onMessagesChange,
  fetchUrl,
  postUrl,
  allowEmailNotify = false,
  emptyHint,
  compact = false,
}: {
  orderNumber: string;
  viewerRole: "CUSTOMER" | "ADMIN";
  messages: OrderChatMessageItem[];
  onMessagesChange: (next: OrderChatMessageItem[]) => void;
  fetchUrl: string;
  postUrl: string;
  allowEmailNotify?: boolean;
  emptyHint?: string;
  compact?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastCountRef = useRef(messages.length);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const onMessagesChangeRef = useRef(onMessagesChange);
  onMessagesChangeRef.current = onMessagesChange;

  // Sync / poll messages for this active order every 4s
  useEffect(() => {
    let active = true;
    async function poll() {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      try {
        const res = await fetch(fetchUrl);
        if (!res.ok || !active) return;
        const data = (await res.json()) as { messages?: OrderChatMessageItem[] };
        if (data.messages && active) {
          const cur = messagesRef.current;
          const next = data.messages;
          const changed =
            next.length !== cur.length ||
            next[next.length - 1]?.id !== cur[cur.length - 1]?.id;
          if (changed) {
            onMessagesChangeRef.current(next);
          }
        }
      } catch {
        // ignore transient network errors
      }
    }
    poll();
    const id = setInterval(poll, 4000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [fetchUrl]);

  useEffect(() => {
    if (messages.length >= lastCountRef.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
    lastCountRef.current = messages.length;
  }, [messages.length, orderNumber]);

  async function sendMessage() {
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(postUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          body: trimmed,
          ...(allowEmailNotify ? { notifyEmail } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Failed to send message.");
        return;
      }
      setDraft("");
      if (Array.isArray(data.messages)) {
        onMessagesChange(data.messages);
      }
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendMessage();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-background">
      {/* Chat Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/12 text-primary">
            <MessageCircle className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-xs font-medium text-foreground">
              Order Discussion · <span className="font-mono text-primary">{orderNumber}</span>
            </p>
            <p className="text-[10px] text-muted-foreground">
              Messages in this thread stay scoped strictly to this order
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {messages.length} {messages.length === 1 ? "message" : "messages"}
        </span>
      </div>

      {/* Messages Feed */}
      <div
        ref={scrollRef}
        className={`flex-1 space-y-3 overflow-y-auto p-4 ${
          compact ? "max-h-[300px] min-h-[190px]" : "max-h-[380px] min-h-[240px]"
        }`}
      >
        {messages.length === 0 ? (
          <div className="flex h-full min-h-[150px] flex-col items-center justify-center text-center">
            <p className="font-mono text-[11px] uppercase tracking-wider text-primary">No messages yet</p>
            <p className="mt-1.5 max-w-xs text-xs text-muted-foreground">
              {emptyHint ??
                "Send a message here about requirements, timelines, credentials, or deliverables for this order."}
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderRole === viewerRole;
            return (
              <div key={msg.id} className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
                <div className="mb-1 flex items-center gap-1.5 px-1 text-[10px] text-muted-foreground">
                  <span className="font-medium text-foreground/80">
                    {isOwn ? "You" : msg.senderName}
                  </span>
                  <span>·</span>
                  <span>{formatMessageTime(msg.createdAt)}</span>
                </div>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-xs leading-relaxed sm:text-sm ${
                    isOwn
                      ? "rounded-br-sm bg-secondary text-secondary-foreground"
                      : "rounded-bl-sm border border-border bg-card text-foreground"
                  }`}
                >
                  {msg.body}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="border-t border-border bg-card/70 p-3">
        {allowEmailNotify && (
          <label className="mb-2 inline-flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              checked={notifyEmail}
              onChange={(e) => setNotifyEmail(e.target.checked)}
              className="accent-primary"
            />
            <Mail className="h-3 w-3 text-primary" />
            Also email client about this message (via SMTP)
          </label>
        )}
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message about ${orderNumber}… (Enter to send)`}
            className="min-h-[42px] max-h-28 flex-1 resize-none rounded-2xl border border-input bg-background px-3.5 py-2.5 text-xs text-foreground outline-none transition focus:border-primary sm:text-sm"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground transition-transform hover:scale-[1.02] disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            Send
          </button>
        </div>
        {error && <p className="mt-1.5 text-[11px] text-destructive">{error}</p>}
      </form>
    </div>
  );
}
