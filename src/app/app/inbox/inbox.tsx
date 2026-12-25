"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, MessageSquarePlus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/client/api-client";
import { debounce, useRealtime } from "@/lib/client/realtime";
import { NativeSelect } from "@/components/native-select";
import { NamePlate } from "@/components/crm/name-plate";
import { cn } from "@/lib/utils";
import { ChatPane } from "./chat-pane";
import { ConversationRow } from "./conversation-row";
import { NewChatDialog } from "./new-chat-dialog";
import type { ConversationItem, InboxContext } from "./types";

type StatusFilter = "OPEN" | "PENDING" | "CLOSED" | "ALL";
type AssigneeFilter = "all" | "me" | "unassigned";

export function Inbox({ ctx, initialConversationId }: { ctx: InboxContext; initialConversationId: string | null }) {
  const t = useTranslations("inbox");
  const [status, setStatus] = useState<StatusFilter>("OPEN");
  const [assignee, setAssignee] = useState<AssigneeFilter>("all");
  const [accountId, setAccountId] = useState("");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ConversationItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId);
  const [newChatOpen, setNewChatOpen] = useState(false);

  const params = useMemo(() => {
    const p = new URLSearchParams({ status, assignee });
    if (accountId) p.set("accountId", accountId);
    if (query.trim()) p.set("q", query.trim());
    return p.toString();
  }, [status, assignee, accountId, query]);

  const load = useCallback(async () => {
    const res = await apiFetch<{ conversations: ConversationItem[]; nextCursor: string | null }>(`/api/inbox/conversations?${params}`);
    if (res.ok && res.data) {
      setItems(res.data.conversations);
      setNextCursor(res.data.nextCursor);
    }
    setLoading(false);
  }, [params]);

  useEffect(() => {
    const timer = setTimeout(load, query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query]);

  async function loadMore() {
    if (!nextCursor) return;
    const res = await apiFetch<{ conversations: ConversationItem[]; nextCursor: string | null }>(`/api/inbox/conversations?${params}&cursor=${nextCursor}`);
    if (res.ok && res.data) {
      setItems((prev) => [...prev, ...res.data!.conversations.filter((c) => !prev.some((p) => p.id === c.id))]);
      setNextCursor(res.data.nextCursor);
    }
  }

  // Any message or conversation change in this workspace refreshes the list (coalesced)
  const refresh = useMemo(() => debounce(() => void load(), 400), [load]);
  useRealtime("message.created", refresh);
  useRealtime("message.updated", refresh);
  useRealtime("conversation.updated", refresh);
  useRealtime("contact.updated", refresh);
  useRealtime("store.order", refresh);
  useRealtime("store.order_moved", refresh);

  // Keep the URL shareable (?c=<id>) without a navigation
  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedId) url.searchParams.set("c", selectedId);
    else url.searchParams.delete("c");
    window.history.replaceState(null, "", url);
  }, [selectedId]);

  const noNumbers = ctx.accounts.length === 0;
  // The chat to open first: whoever has waited longest for an answer
  const waiting = items.filter((c) => c.unreadCount > 0);
  const next = waiting.at(-1);

  return (
    <div className="flex h-full">
      {/* Conversation list (hidden on mobile while a chat is open) */}
      <section className={cn("flex w-full flex-col border-e bg-background md:w-80 xl:w-96", selectedId && "hidden md:flex")}>
        <div className="grid gap-3 px-3 pt-4">
          <div className="flex items-center gap-2">
            <h1 className="flex-1 text-2xl leading-none font-semibold">{t("title")}</h1>
            <Button className="h-10 px-3 text-[15px] font-bold" onClick={() => setNewChatOpen(true)} disabled={noNumbers}>
              <MessageSquarePlus className="size-5" />
              {t("newChat")}
            </Button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("search")} className="h-11 bg-card ps-10 text-base md:text-base" aria-label={t("search")} />
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("assigneeFilter")}>
            {(["me", "unassigned"] as const).map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={assignee === a}
                onClick={() => setAssignee(assignee === a ? "all" : a)}
                className={cn("h-9 rounded-md border-2 px-3 text-[15px] font-semibold transition-colors", assignee === a ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground/40")}
              >
                {t(`assignee.${a}`)}
              </button>
            ))}
            {ctx.accounts.length > 1 && (
              <NativeSelect aria-label={t("numberFilter")} value={accountId} onChange={(e) => setAccountId(e.target.value)} className="min-w-0 flex-1 text-[15px]">
                <option value="">{t("allNumbers")}</option>
                {ctx.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </NativeSelect>
            )}
          </div>
          <div className="flex border-b-4 border-foreground" role="group" aria-label={t("statusFilter")}>
            {(["OPEN", "PENDING", "CLOSED", "ALL"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
                className={cn("h-10 flex-1 rounded-t-md px-1 text-[15px] font-bold transition-colors", status === s ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
              >
                {t(`status.${s}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {noNumbers ? (
            <div className="px-6 py-10 text-center text-base text-muted-foreground">
              {t("noNumbers")}{" "}
              <a href="/app/settings/numbers" className="font-medium text-primary hover:underline">
                {t("connectNumber")}
              </a>
            </div>
          ) : loading && items.length === 0 ? (
            <div className="px-6 py-10 text-center text-base text-muted-foreground">{t("loading")}</div>
          ) : items.length === 0 ? (
            <div className="px-6 py-10 text-center text-base text-muted-foreground">{query || assignee !== "all" || accountId ? t("emptyFiltered") : t(`emptyIn.${status}`)}</div>
          ) : (
            <>
              {items.map((c) => (
                <ConversationRow key={c.id} item={c} showNumber={ctx.accounts.length > 1} selected={c.id === selectedId} onSelect={() => setSelectedId(c.id)} />
              ))}
              {nextCursor && (
                <div className="p-3">
                  <Button variant="outline" className="h-10 w-full text-[15px]" onClick={loadMore}>
                    {t("loadMore")}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Chat */}
      <section className={cn("min-w-0 flex-1", !selectedId && "hidden md:flex")}>
        {selectedId ? (
          <ChatPane key={selectedId} conversationId={selectedId} ctx={ctx} onBack={() => setSelectedId(null)} onChanged={refresh} />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted/70 p-8">
            {next ? (
              <div className="grid w-full max-w-md gap-5">
                <h2 className="text-3xl leading-tight font-semibold text-balance">{t("waitingTitle", { count: waiting.length })}</h2>
                <button type="button" onClick={() => setSelectedId(next.id)} className="group flex items-center gap-4 rounded-md border bg-card p-4 text-start shadow-sm transition-shadow hover:shadow-md">
                  <NamePlate name={next.contact.name} phone={next.contact.phone} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-lg leading-tight font-bold">{next.contact.name}</span>
                    <span className="block truncate text-base text-muted-foreground">{next.lastMessagePreview}</span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1 rtl:rotate-180" />
                </button>
              </div>
            ) : (
              <div className="grid max-w-sm gap-2">
                <h2 className="text-3xl leading-tight font-semibold">{loading ? t("loading") : t("caughtUp")}</h2>
                {!loading && <p className="text-lg text-muted-foreground">{t("pickConversation")}</p>}
              </div>
            )}
          </div>
        )}
      </section>

      <NewChatDialog
        open={newChatOpen}
        onOpenChange={setNewChatOpen}
        accounts={ctx.accounts}
        onStarted={(id) => {
          setNewChatOpen(false);
          setSelectedId(id);
          void load();
        }}
      />
    </div>
  );
}
