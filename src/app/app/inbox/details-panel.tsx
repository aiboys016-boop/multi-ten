"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Ban, Clock, QrCode, ShieldCheck, X } from "lucide-react";
import type { Order, OrderPayment, OrderStatus } from "@/app/app/store/types";
import { NamePlate } from "@/components/crm/name-plate";
import { NativeSelect } from "@/components/native-select";
import { CustomerSlip, type CustomerShop } from "@/components/store/customer-orders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/client/api-client";
import { formatPrice } from "@/lib/store/format";
import { cn } from "@/lib/utils";
import { SummaryButton } from "./ai-tools";
import { AutomationPanel, type AutomationState } from "./automation-panel";
import type { ConversationItem, InboxContext, NoteItem } from "./types";

export function DetailsPanel({
  conversation,
  notes,
  automation,
  ctx,
  shop,
  moving,
  onMoveOrder,
  onPayOrder,
  onChanged,
}: {
  conversation: ConversationItem;
  notes: NoteItem[];
  automation: AutomationState;
  ctx: InboxContext;
  shop: CustomerShop | null;
  moving: string | null;
  onMoveOrder: (o: Order, status: OrderStatus) => void;
  onPayOrder: (o: Order, payment: OrderPayment) => void;
  onChanged: () => Promise<void>;
}) {
  const t = useTranslations("inbox");
  const format = useFormatter();
  const [note, setNote] = useState("");
  const [tagName, setTagName] = useState("");
  const c = conversation;

  async function patch(body: Record<string, unknown>, success?: string) {
    const res = await apiFetch(`/api/inbox/conversations/${c.id}`, { method: "PATCH", body });
    if (!res.ok) return toast.error(res.error);
    if (success) toast.success(success);
    await onChanged();
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    const res = await apiFetch(`/api/inbox/conversations/${c.id}/notes`, { body: { body: note } });
    if (!res.ok) return toast.error(res.error);
    setNote("");
    await onChanged();
  }

  async function addTag(e: React.FormEvent) {
    e.preventDefault();
    if (!tagName.trim()) return;
    const res = await apiFetch(`/api/contacts/${c.contact.id}/tags`, { body: { name: tagName.trim() } });
    if (!res.ok) return toast.error(res.error);
    setTagName("");
    await onChanged();
  }

  async function removeTag(tagId: string) {
    const res = await apiFetch(`/api/contacts/${c.contact.id}/tags?tagId=${tagId}`, { method: "DELETE", body: {} });
    if (!res.ok) return toast.error(res.error);
    await onChanged();
  }

  const heading = "text-base font-bold";

  return (
    <div className="grid gap-6 p-4 pt-5 text-[15px]">
      <div className="flex items-start gap-3 pe-8 2xl:pe-0">
        <NamePlate name={c.contact.name} phone={c.contact.phone} size="lg" />
        <div className="min-w-0">
          <div className="text-xl leading-tight font-extrabold break-words">{c.contact.name}</div>
          <div className="text-muted-foreground tabular-nums">+{c.contact.phone}</div>
          {c.contact.waName && c.contact.savedName && c.contact.waName !== c.contact.savedName && <div className="text-sm text-muted-foreground">{t("onWhatsAppAs", { name: c.contact.waName })}</div>}
          <Link href={`/app/contacts/${c.contact.id}`} className="font-semibold text-primary underline-offset-4 hover:underline">
            {t("viewProfile")}
          </Link>
          {c.contact.optedOut && (
            <p className="mt-1 flex items-center gap-1.5 text-destructive">
              <Ban className="size-4" />
              {t("optedOut")}
            </p>
          )}
        </div>
      </div>

      {shop && (
        <section className="-mx-4 grid gap-3 bg-muted/70 px-4 py-4">
          <h3 className={cn(heading, "flex items-baseline justify-between gap-2")}>
            {t("orders")}
            {shop.orderCount > 0 && <span className="font-medium text-muted-foreground tabular-nums">{t("ordersTotal", { count: shop.orderCount, total: formatPrice(shop.spent, shop.currency) })}</span>}
          </h3>
          {shop.orders.length === 0 && <p className="text-muted-foreground">{t("noOrders")}</p>}
          {shop.orders.slice(0, 4).map((o) => (
            <CustomerSlip key={o.id} order={o} currency={shop.currency} upi={!!shop.upiId} moving={moving === o.id} onMove={onMoveOrder} onPay={onPayOrder} />
          ))}
        </section>
      )}

      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className={heading}>{t("notes")}</h3>
          <SummaryButton conversationId={c.id} onNoteSaved={() => void onChanged()} />
        </div>
        {notes.length === 0 && <p className="text-sm text-muted-foreground">{t("notesHint")}</p>}
        {notes.map((n) => (
          <div key={n.id} className="rounded-sm bg-amber-100 p-3 text-amber-950">
            <p className="break-words whitespace-pre-wrap">{n.body}</p>
            <p className="mt-1 text-sm opacity-75">
              {n.author ?? t("someone")}, {format.dateTime(new Date(n.createdAt), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
            </p>
          </div>
        ))}
        <form onSubmit={addNote} className="grid gap-2">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={4000} placeholder={t("notePlaceholder")} aria-label={t("notePlaceholder")} className="text-base md:text-base" />
          {note.trim() && (
            <Button type="submit" className="h-10 justify-self-end px-4 text-[15px]">
              {t("addNote")}
            </Button>
          )}
        </form>
      </div>

      <div className="grid gap-2">
        <h3 className={heading}>{t("tags")}</h3>
        {c.contact.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {c.contact.tags.map((tag) => (
              <span key={tag.id} className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card ps-2.5 pe-1 font-medium">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: tag.color }} />
                {tag.name}
                <button type="button" onClick={() => void removeTag(tag.id)} aria-label={t("removeTag", { name: tag.name })} className="rounded p-1 text-muted-foreground hover:text-destructive">
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
        <form onSubmit={addTag} className="flex gap-2">
          <Input value={tagName} onChange={(e) => setTagName(e.target.value)} placeholder={t("addTag")} maxLength={30} aria-label={t("addTag")} className="h-10 text-base md:text-base" />
          <Button type="submit" variant="outline" className="h-10 px-3 text-[15px]" disabled={!tagName.trim()}>
            {t("add")}
          </Button>
        </form>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="assignee" className={heading}>{t("assignedTo")}</Label>
        <NativeSelect id="assignee" className="h-10 text-base" value={c.assignee?.id ?? ""} onChange={(e) => void patch({ assigneeId: e.target.value || null })}>
          <option value="">{t("unassigned")}</option>
          {ctx.members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
              {m.id === ctx.me.id ? ` (${t("you")})` : ""}
            </option>
          ))}
        </NativeSelect>
      </div>

      <div className="grid gap-2">
        <h3 className={heading}>{t("conversationStatus")}</h3>
        <div className="flex gap-1 rounded-md bg-muted p-1" role="group" aria-label={t("conversationStatus")}>
          {(["OPEN", "PENDING", "CLOSED"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={c.status === s} onClick={() => c.status !== s && void patch({ status: s })} className={cn("h-9 flex-1 rounded font-semibold transition-colors", c.status === s ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {t(`status.${s}`)}
            </button>
          ))}
        </div>
      </div>

      <AutomationPanel conversationId={c.id} state={automation} onChanged={() => void onChanged()} />

      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const name = String(new FormData(e.currentTarget).get("contactName") ?? "").trim();
          void patch({ contactName: name || null }, t("saved"));
        }}
      >
        <Label htmlFor="contactName" className={heading}>{t("contactName")}</Label>
        <div className="flex gap-2">
          <Input id="contactName" name="contactName" defaultValue={c.contact.savedName ?? ""} placeholder={c.contact.waName ?? ""} maxLength={100} key={c.contact.savedName ?? ""} className="h-10 text-base md:text-base" />
          <Button type="submit" variant="outline" className="h-10 px-3 text-[15px]">
            {t("save")}
          </Button>
        </div>
      </form>

      <div className="grid gap-1 text-muted-foreground">
        <h3 className={cn(heading, "text-foreground")}>{t("viaNumber")}</h3>
        <div className="flex items-center gap-2">
          {c.account.channel === "OFFICIAL" ? <ShieldCheck className="size-4 shrink-0 text-primary" /> : <QrCode className="size-4 shrink-0" />}
          <span className="truncate">
            {c.account.name}
            {c.account.phone ? ` (+${c.account.phone})` : ""}
          </span>
        </div>
        {c.window && (
          <div className={cn("flex items-center gap-2", !c.window.open && "text-amber-800")}>
            <Clock className="size-4 shrink-0" />
            {c.window.open && c.window.expiresAt ? t("windowOpenUntil", { time: format.dateTime(new Date(c.window.expiresAt), { weekday: "short", hour: "numeric", minute: "2-digit" }) }) : t("windowClosedShort")}
          </div>
        )}
      </div>
    </div>
  );
}
