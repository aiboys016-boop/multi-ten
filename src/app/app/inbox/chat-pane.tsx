"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CircleCheck, PanelRight, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { NamePlate } from "@/components/crm/name-plate";
import { useMoveOrder, type CustomerShop } from "@/components/store/customer-orders";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { apiFetch } from "@/lib/client/api-client";
import { cn } from "@/lib/utils";
import { debounce, getSocket, useRealtime } from "@/lib/client/realtime";
import { orderMessage, pileOf } from "@/lib/store/order-text";
import { Composer } from "./composer";
import type { AutomationState } from "./automation-panel";
import { DetailsPanel } from "./details-panel";
import { MessageBubble } from "./message-bubble";
import { OrderStrip } from "./order-strip";
import type { ConversationItem, ConversationStatus, InboxContext, MessageItem, NoteItem } from "./types";

interface Presence {
  name: string;
  state: "viewing" | "typing";
  at: number;
}

export function ChatPane({
  conversationId,
  ctx,
  onBack,
  onChanged,
}: {
  conversationId: string;
  ctx: InboxContext;
  onBack: () => void;
  onChanged: () => void;
}) {
  const t = useTranslations("inbox");
  const format = useFormatter();
  const [conversation, setConversation] = useState<ConversationItem | null>(null);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [automation, setAutomation] = useState<AutomationState>({ pausedUntil: null, session: null });
  const [shop, setShop] = useState<CustomerShop | null>(null);
  const [draft, setDraft] = useState<{ text: string } | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [replyTo, setReplyTo] = useState<MessageItem | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [presence, setPresence] = useState<Record<string, Presence>>({});
  const scroller = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  const loadConversation = useCallback(async () => {
    const res = await apiFetch<{ conversation: ConversationItem; notes: NoteItem[]; automation: AutomationState; shop: CustomerShop | null }>(`/api/inbox/conversations/${conversationId}`);
    if (res.status === 404) return setNotFound(true);
    if (res.ok && res.data) {
      setConversation(res.data.conversation);
      setNotes(res.data.notes);
      setAutomation(res.data.automation);
      setShop(res.data.shop);
    }
  }, [conversationId]);

  // Latest page, merged with any older pages already loaded
  const loadLatest = useCallback(async () => {
    const res = await apiFetch<{ messages: MessageItem[]; hasMore: boolean }>(`/api/inbox/conversations/${conversationId}/messages`);
    if (!res.ok || !res.data) return;
    const latest = res.data.messages;
    setMessages((prev) => {
      const byId = new Map(prev.map((m) => [m.id, m]));
      for (const m of latest) byId.set(m.id, m);
      return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    });
    setHasMore((h) => (messages.length === 0 ? res.data!.hasMore : h));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the first page decides hasMore
  }, [conversationId]);

  async function loadOlder() {
    const oldest = messages[0];
    if (!oldest) return;
    const el = scroller.current;
    const prevHeight = el?.scrollHeight ?? 0;
    const res = await apiFetch<{ messages: MessageItem[]; hasMore: boolean }>(`/api/inbox/conversations/${conversationId}/messages?before=${oldest.id}`);
    if (!res.ok || !res.data) return;
    stickToBottom.current = false;
    setMessages((prev) => [...res.data!.messages.filter((m) => !prev.some((p) => p.id === m.id)), ...prev]);
    setHasMore(res.data.hasMore);
    // Keep the viewport on the same message after prepending
    requestAnimationFrame(() => {
      if (el) el.scrollTop = el.scrollHeight - prevHeight;
    });
  }

  const markRead = useCallback(() => {
    void apiFetch(`/api/inbox/conversations/${conversationId}/read`, { method: "POST", body: {} }).then(onChanged);
  }, [conversationId, onChanged]);

  useEffect(() => {
    // Data loads set state only after their fetch resolves, not synchronously in the effect
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadConversation();
    void loadLatest();
    markRead();
    const socket = getSocket();
    socket.emit("conversation.presence", { conversationId, state: "viewing" });
    return () => {
      socket.emit("conversation.presence", { conversationId, state: "left" });
    };
  }, [conversationId, loadConversation, loadLatest, markRead]);

  const refreshMessages = useMemo(() => debounce(() => void loadLatest(), 150), [loadLatest]);
  const refreshConversation = useMemo(() => debounce(() => void loadConversation(), 300), [loadConversation]);

  useRealtime<{ conversationId: string }>("message.created", (ev) => {
    if (ev.conversationId !== conversationId) return;
    refreshMessages();
    refreshConversation();
    if (document.visibilityState === "visible") markRead();
  });
  useRealtime<{ conversationId: string }>("message.updated", (ev) => {
    if (ev.conversationId === conversationId) refreshMessages();
  });
  useRealtime<{ conversationId: string }>("conversation.updated", (ev) => {
    if (ev.conversationId === conversationId) refreshConversation();
  });
  useRealtime("contact.updated", refreshConversation);
  useRealtime("store.order", refreshConversation);
  useRealtime("store.order_moved", refreshConversation);
  useRealtime<{ conversationId: string; userId: string; name: string; state: "viewing" | "typing" | "left" }>("conversation.presence", (ev) => {
    if (ev.conversationId !== conversationId || ev.userId === ctx.me.id) return;
    setPresence((p) => {
      const next = { ...p };
      if (ev.state === "left") delete next[ev.userId];
      else next[ev.userId] = { name: ev.name, state: ev.state, at: Date.now() };
      return next;
    });
  });
  // Typing indicators fade after a few seconds without updates
  useEffect(() => {
    const timer = setInterval(() => {
      setPresence((p) => {
        const now = Date.now();
        let changed = false;
        const next: Record<string, Presence> = {};
        for (const [id, v] of Object.entries(p)) {
          if (v.state === "typing" && now - v.at > 6000) {
            next[id] = { ...v, state: "viewing" };
            changed = true;
          } else next[id] = v;
        }
        return changed ? next : p;
      });
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  // Follow new messages while the user is at the bottom
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Confirming an order writes the message that tells the customer; the agent only presses Send
  const { moving, move, pay } = useMoveOrder((order, undone) => {
    if (shop && !undone) setDraft({ text: orderMessage(order, shop, window.location.origin) });
    void loadConversation();
    onChanged();
  }, refreshConversation);

  async function setStatus(status: ConversationStatus, undo = false) {
    const before = conversation?.status;
    const res = await apiFetch(`/api/inbox/conversations/${conversationId}`, { method: "PATCH", body: { status } });
    if (!res.ok) return void toast.error(res.error);
    await loadConversation();
    onChanged();
    if (undo || !before) return;
    toast.success(t(status === "CLOSED" ? "chatClosed" : "chatReopened"), { action: { label: t("undo"), onClick: () => void setStatus(before, true) } });
  }

  const byId = useMemo(() => new Map(messages.map((m) => [m.id, m])), [messages]);
  const others = Object.values(presence);
  const typing = others.filter((p) => p.state === "typing");

  if (notFound) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-sm text-muted-foreground">
        {t("notFound")}
        <Button variant="outline" size="sm" onClick={onBack}>
          {t("back")}
        </Button>
      </div>
    );
  }

  const active = (shop?.orders ?? []).filter((o) => ["new", "confirmed"].includes(pileOf(o.status))).sort((a, b) => Number(pileOf(b.status) === "new") - Number(pileOf(a.status) === "new"));
  const day = (d: Date) => format.dateTime(d, { weekday: "long", day: "numeric", month: "long" });
  const today = day(new Date());
  const yesterday = day(new Date(Date.now() - 86_400_000));
  const dayLabel = (d: string) => (d === today ? t("today") : d === yesterday ? t("yesterday") : d);

  const details = conversation && (
    <DetailsPanel
      conversation={conversation}
      notes={notes}
      automation={automation}
      ctx={ctx}
      shop={shop}
      moving={moving}
      onMoveOrder={move}
      onPayOrder={pay}
      onChanged={async () => {
        await loadConversation();
        onChanged();
      }}
    />
  );

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col bg-muted/70">
        <header className="flex items-center gap-2 border-b bg-background px-2 py-2 sm:px-4">
          <Button variant="ghost" size="icon" className="size-10 md:hidden" onClick={onBack} aria-label={t("back")}>
            <ArrowLeft className="size-5" />
          </Button>
          {conversation && <NamePlate name={conversation.contact.name} phone={conversation.contact.phone} size="sm" />}
          <div className="min-w-0 flex-1 ps-1">
            <div className="truncate text-lg leading-tight font-bold">{conversation?.contact.name ?? "…"}</div>
            <div className={cn("truncate text-sm text-muted-foreground", typing.length > 0 && "font-semibold text-[#0a6437]")}>
              {typing.length > 0
                ? t("typing", { names: typing.map((p) => p.name).join(", ") })
                : others.length > 0
                  ? t("viewing", { names: others.map((p) => p.name).join(", ") })
                  : conversation
                    ? ctx.accounts.length > 1 ? `+${conversation.contact.phone}, ${conversation.account.name}` : `+${conversation.contact.phone}`
                    : ""}
            </div>
          </div>
          {conversation &&
            (conversation.status === "CLOSED" ? (
              <Button variant="outline" className="h-10 px-3 text-[15px] font-semibold" onClick={() => void setStatus("OPEN")}>
                <RotateCcw className="size-4" />
                {t("reopenChat")}
              </Button>
            ) : (
              <Button variant="outline" className="h-10 px-3 text-[15px] font-semibold" onClick={() => void setStatus("CLOSED")} aria-label={t("closeChat")}>
                <CircleCheck className="size-5" />
                <span className="hidden sm:inline">{t("closeChat")}</span>
              </Button>
            ))}
          <Button variant="ghost" size="icon" className="size-10 2xl:hidden" onClick={() => setDetailsOpen(true)} aria-label={t("details")}>
            <PanelRight className="size-5" />
          </Button>
        </header>

        {active[0] && shop && <OrderStrip key={active[0].id} order={active[0]} others={active.length - 1} currency={shop.currency} moving={moving === active[0].id} onMove={move} onMore={() => setDetailsOpen(true)} />}

        <div
          ref={scroller}
          className="flex-1 overflow-y-auto px-3 py-4 sm:px-6"
          onScroll={(e) => {
            const el = e.currentTarget;
            stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
        >
          {hasMore && (
            <div className="mb-4 text-center">
              <Button variant="ghost" size="sm" onClick={loadOlder}>
                {t("loadOlder")}
              </Button>
            </div>
          )}
          <div className="grid gap-2">
            {messages.map((m, i) => {
              const d = day(new Date(m.createdAt));
              const newDay = i === 0 || day(new Date(messages[i - 1]!.createdAt)) !== d;
              return (
                <Fragment key={m.id}>
                  {newDay && <p className="my-2 justify-self-center rounded-md bg-background px-3 py-1 text-sm font-semibold text-muted-foreground shadow-xs">{dayLabel(d)}</p>}
                  <MessageBubble m={m} quoted={m.replyToId ? byId.get(m.replyToId) : undefined} onReply={() => setReplyTo(m)} />
                </Fragment>
              );
            })}
          </div>
          {messages.length === 0 && conversation && <p className="mt-10 text-center text-base text-muted-foreground">{t("startTheConversation")}</p>}
        </div>

        {conversation && (
          <Composer
            conversation={conversation}
            canned={ctx.canned}
            draft={draft}
            replyTo={replyTo}
            onCancelReply={() => setReplyTo(null)}
            onSent={() => {
              setReplyTo(null);
              stickToBottom.current = true;
              void loadLatest();
              onChanged();
            }}
          />
        )}
      </div>

      {/* Details: side panel on wide screens, sheet on smaller ones */}
      <aside className="hidden w-80 shrink-0 overflow-y-auto border-s bg-background 2xl:block">{details}</aside>
      <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
        <SheetContent side="right" className="w-[22rem] max-w-[92vw] overflow-y-auto p-0 2xl:hidden">
          <SheetTitle className="sr-only">{t("details")}</SheetTitle>
          {details}
        </SheetContent>
      </Sheet>
    </div>
  );
}
