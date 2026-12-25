"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useMemo, useState } from "react";
import { ArrowLeft, MessageSquare, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ConsentBadge } from "../contacts-view";
import { DealDialog } from "@/components/crm/deal-dialog";
import { displayFieldValue, FieldInput, fieldValuesFromForm } from "@/components/crm/field-input";
import { formatMoney } from "@/components/crm/format";
import { Ledger, onCover, onCoverQuiet } from "@/components/crm/ledger";
import { LocalTime } from "@/components/crm/local-time";
import { NamePlate } from "@/components/crm/name-plate";
import { TaskDialog } from "@/components/crm/task-dialog";
import { TaskList } from "@/components/crm/task-list";
import { Timeline } from "@/components/crm/timeline";
import type { ContactItem, DealItem, FieldDefItem, Member, PipelineItem, TaskItem, TimelineEntry } from "@/components/crm/types";
import { Field, FormMessage } from "@/components/forms";
import { NativeSelect } from "@/components/native-select";
import { PaymentCheck } from "@/components/store/order-payment";
import { OrderLines, OrderStatusMark, useMoveOrder, type CustomerShop } from "@/components/store/customer-orders";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/client/api-client";
import { debounce, useRealtime } from "@/lib/client/realtime";
import { formatPrice } from "@/lib/store/format";
import { NEXT_STEP, pileOf } from "@/lib/store/order-text";
import { cn } from "@/lib/utils";

interface Detail {
  contact: ContactItem;
  conversations: { id: string; status: string; lastMessageAt: string | null; account: { id: string; name: string; channel: "OFFICIAL" | "QR" } }[];
  deals: DealItem[];
  tasks: TaskItem[];
  shop: CustomerShop | null;
}

interface Account {
  id: string;
  name: string;
  phone: string | null;
  channel: "OFFICIAL" | "QR";
  status: string;
}

export function ContactProfile({
  initial,
  initialTimeline,
  fields,
  members,
  accounts,
  pipelines,
  tagNames,
  currency,
  meId,
  isAdmin,
}: {
  initial: Detail;
  initialTimeline: { items: TimelineEntry[]; nextBefore: string | null };
  fields: FieldDefItem[];
  members: Member[];
  accounts: Account[];
  pipelines: PipelineItem[];
  tagNames: string[];
  currency: string;
  meId: string;
  isAdmin: boolean;
}) {
  const t = useTranslations("contacts");
  const tc = useTranslations("crm");
  const router = useRouter();
  const [detail, setDetail] = useState(initial);
  const [entries, setEntries] = useState(initialTimeline.items);
  const [nextBefore, setNextBefore] = useState(initialTimeline.nextBefore);
  const [editing, setEditing] = useState(false);
  const [dealOpen, setDealOpen] = useState(false);
  const [task, setTask] = useState<TaskItem | "new" | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [opening, setOpening] = useState(false);
  const [now] = useState(() => Date.now());
  const c = detail.contact;
  const id = c.id;

  const reload = useCallback(async () => {
    const [d, tl] = await Promise.all([apiFetch<Detail>(`/api/contacts/${id}`), apiFetch<{ items: TimelineEntry[]; nextBefore: string | null }>(`/api/contacts/${id}/timeline`)]);
    if (d.status === 404) return router.replace("/app/contacts");
    if (d.ok && d.data) setDetail(d.data);
    if (tl.ok && tl.data) {
      setEntries(tl.data.items);
      setNextBefore(tl.data.nextBefore);
    }
  }, [id, router]);

  const refresh = useMemo(() => debounce(() => void reload(), 400), [reload]);
  useRealtime<{ contactId?: string }>("contact.updated", (ev) => ev.contactId === id && refresh());
  useRealtime<{ conversationId: string }>("message.created", (ev) => detail.conversations.some((cv) => cv.id === ev.conversationId) && refresh());
  useRealtime("deals.changed", refresh);
  useRealtime("tasks.changed", refresh);
  useRealtime("store.order", refresh);
  useRealtime("store.order_moved", refresh);
  const { moving, move, pay } = useMoveOrder(() => void reload(), () => void reload());
  const step = useTranslations("counter.step");

  async function loadOlder() {
    if (!nextBefore) return;
    const res = await apiFetch<{ items: TimelineEntry[]; nextBefore: string | null }>(`/api/contacts/${id}/timeline?before=${encodeURIComponent(nextBefore)}`);
    if (!res.ok || !res.data) return;
    setEntries((prev) => [...prev, ...res.data!.items]);
    setNextBefore(res.data.nextBefore);
  }

  async function patch(body: Record<string, unknown>) {
    const res = await apiFetch<Detail>(`/api/contacts/${id}`, { method: "PATCH", body });
    if (!res.ok) {
      toast.error(res.error);
      return false;
    }
    setDetail(res.data!);
    void reload();
    return true;
  }

  async function addTag(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("tag") as HTMLInputElement;
    const name = input.value.trim();
    if (!name) return;
    const res = await apiFetch(`/api/contacts/${id}/tags`, { body: { name } });
    if (!res.ok) return toast.error(res.error);
    input.value = "";
    void reload();
  }

  async function removeTag(tagId: string) {
    const res = await apiFetch(`/api/contacts/${id}/tags?tagId=${tagId}`, { method: "DELETE", body: {} });
    if (!res.ok) return toast.error(res.error);
    void reload();
  }

  async function remove() {
    if (!confirm(t("confirmDelete", { name: c.name }))) return;
    const res = await apiFetch(`/api/contacts/${id}`, { method: "DELETE", body: {} });
    if (!res.ok) return toast.error(res.error);
    toast.success(t("deleted"));
    router.replace("/app/contacts");
  }

  // With one number there is nothing to choose, unless they asked not to be messaged
  async function message() {
    if (accounts.length !== 1 || c.optedOut) return setChatOpen(true);
    setOpening(true);
    const res = await openChat(accounts[0]!.id, c.phone);
    if (res.data) return router.push(`/app/inbox?c=${res.data.conversation.id}`);
    setOpening(false);
    toast.error(res.error);
  }

  const filledFields = fields.filter((d) => c.fields[d.key] !== undefined && c.fields[d.key] !== "");

  const shop = detail.shop;
  const cover = (
    <div className="grid gap-4">
      <Link href="/app/contacts" className="flex w-fit items-center gap-1.5 text-[15px] font-semibold text-white/85 hover:text-white">
        <ArrowLeft className="size-4 rtl:rotate-180" />
        {t("backToContacts")}
      </Link>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        <NamePlate name={c.name} phone={c.phone} size="lg" className="ring-2 ring-white/70" />
        <div className="min-w-0 flex-1 basis-52">
          <h1 className="text-3xl leading-tight font-semibold break-words sm:text-4xl">{c.name}</h1>
          <p className="text-lg text-white/85 tabular-nums">+{c.phone}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button className={onCover} onClick={message} disabled={accounts.length === 0 || opening}>
            <MessageSquare className="size-5" />
            {t("message")}
          </Button>
          <Button variant="outline" className={onCoverQuiet} onClick={() => setTask("new")}>
            {tc("newTask")}
          </Button>
          <Button variant="outline" className={onCoverQuiet} onClick={() => setDealOpen(true)}>
            {tc("newDeal")}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid gap-8">
      <Ledger cover={cover}>
        {shop && (
          <>
            {shop.orderCount > 0 && (
              <dl className="flex flex-wrap items-end gap-x-10 gap-y-3 px-5 py-5">
                <div>
                  <dt className="text-[15px] text-muted-foreground">{t("totalBought")}</dt>
                  <dd className="narrow text-4xl leading-none font-extrabold tabular-nums">{formatPrice(shop.spent, shop.currency)}</dd>
                </div>
                <div>
                  <dt className="text-[15px] text-muted-foreground">{t("orders")}</dt>
                  <dd className="narrow text-4xl leading-none font-extrabold tabular-nums">{shop.orderCount}</dd>
                </div>
              </dl>
            )}
            {shop.orders.length === 0 ? (
              <p className="px-5 py-8 text-base text-muted-foreground">{t("noOrders")}</p>
            ) : (
              <ul className="ledger-ruled [--margin:4.25rem] sm:[--margin:5.5rem]">
                {shop.orders.map((o) => {
                  const next = NEXT_STEP[pileOf(o.status)];
                  return (
                    <li key={o.id} className={cn("ledger-row grid grid-cols-[3.75rem_minmax(0,1fr)_auto] items-start gap-x-5 gap-y-2 py-4 ps-3 pe-4 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto_10rem] sm:ps-4 sm:pe-5", moving === o.id && "opacity-60", o.status === "CANCELLED" && "text-muted-foreground")}>
                      <p className="leading-tight">
                        <LocalTime iso={o.createdAt} options={{ day: "numeric", month: "short" }} className="block font-bold" />
                        <span className="text-[15px] text-muted-foreground">#{o.orderNumber}</span>
                      </p>
                      <div className="min-w-0">
                        <OrderLines order={o} className="text-base" />
                        <OrderStatusMark status={o.status} className="mt-1.5" />
                        <PaymentCheck order={o} currency={shop.currency} upi={!!shop.upiId} busy={moving === o.id} onPay={pay} />
                        {o.customerNote && <p className="mt-1.5 text-[15px] text-muted-foreground">{o.customerNote}</p>}
                      </div>
                      <p className={cn("narrow text-2xl leading-none font-extrabold tabular-nums", o.status === "CANCELLED" && "line-through")}>{formatPrice(o.totalAmount, shop.currency)}</p>
                      {next && (
                        <Button variant={next.status === "CONFIRMED" ? "default" : "outline"} className="col-start-2 col-end-4 h-10 text-[15px] font-bold sm:col-start-4 sm:col-end-5" disabled={moving === o.id} onClick={() => void move(o, next.status)}>
                          {step(next.label)}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {shop.orderCount > shop.orders.length && <p className="ledger-row px-5 py-3 text-[15px] text-muted-foreground">{t("olderOrders", { shown: shop.orders.length, total: shop.orderCount })}</p>}
          </>
        )}
        <div className={cn("grid gap-x-10 gap-y-6 px-5 py-5 sm:grid-cols-2 lg:grid-cols-3", shop && "ledger-row")}>
          <Part title={t("tags")}>
            {c.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {c.tags.map((tag) => (
                  <span key={tag.id} className="inline-flex h-8 items-center gap-1.5 rounded-md border ps-2.5 pe-1 text-[15px] font-medium">
                    <span className="size-2.5 rounded-full" style={{ backgroundColor: tag.color }} />
                    {tag.name}
                    <button type="button" onClick={() => removeTag(tag.id)} aria-label={t("removeTag", { tag: tag.name })} className="rounded p-1 text-muted-foreground hover:text-destructive">
                      <X className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <form onSubmit={addTag} className="flex gap-2">
              <Input name="tag" list="contact-tags" maxLength={30} placeholder={t("addTag")} aria-label={t("addTag")} className="h-10 text-base md:text-base" />
              <datalist id="contact-tags">
                {tagNames.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
              <Button type="submit" variant="outline" className="h-10 px-3 text-[15px]">
                {t("add")}
              </Button>
            </form>
          </Part>

          <Part title={t("consentLabel")}>
            <div className="text-base">
              <ConsentBadge c={c} />
              <p className="text-[15px] text-muted-foreground">
                {c.optedOut ? (
                  <>
                    {t("optedOutSince")} <LocalTime iso={c.optedOutAt} />
                  </>
                ) : c.optedInAt ? (
                  <>
                    {t("optedInSince")} <LocalTime iso={c.optedInAt} />
                    {c.optInSource ? ` (${t(`sources.${c.optInSource}`)})` : ""}
                  </>
                ) : (
                  t("consentUnknownText")
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {!c.optedOut && !c.optedInAt && (
                <Button variant="outline" className="h-10 px-3 text-[15px]" onClick={() => void patch({ optedIn: true })}>
                  {t("recordOptIn")}
                </Button>
              )}
              {!c.optedOut && (
                <Button variant="outline" className="h-10 px-3 text-[15px]" onClick={() => void patch({ optedOut: true })}>
                  {t("markOptedOut")}
                </Button>
              )}
              {c.optedOut && isAdmin && (
                <Button variant="outline" className="h-10 px-3 text-[15px]" onClick={() => confirm(t("confirmResubscribe")) && void patch({ optedOut: false })}>
                  {t("resubscribe")}
                </Button>
              )}
            </div>
          </Part>

          <Part title={t("conversations")}>
            {detail.conversations.length === 0 ? (
              <p className="text-[15px] text-muted-foreground">{t("noConversations")}</p>
            ) : (
              <ul className="grid gap-2">
                {detail.conversations.map((cv) => (
                  <li key={cv.id}>
                    <Link href={`/app/inbox?c=${cv.id}`} className="flex h-10 items-center gap-2 rounded-md border px-3 text-[15px] font-medium hover:bg-accent">
                      <MessageSquare className="size-4 shrink-0 text-[#0c7a43]" />
                      <span className="min-w-0 flex-1 truncate">{cv.account.name}</span>
                      <span className="text-muted-foreground">{tc(`conversationStatus.${cv.status}`)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Part>
        </div>
      </Ledger>

      <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Rail title={t("history")} className="lg:row-span-3">
          <Timeline entries={entries} notePath={`/api/contacts/${id}/notes`} onNoteAdded={reload} hasMore={!!nextBefore} onLoadMore={loadOlder} />
        </Rail>

        <Rail
          title={t("details")}
          action={
            !editing && (
              <button type="button" className="px-1 text-[15px] font-semibold text-primary underline-offset-4 hover:underline" onClick={() => setEditing(true)}>
                {t("edit")}
              </button>
            )
          }
        >
          {editing ? (
            <DetailsForm
              contact={c}
              fields={fields}
              members={members}
              onCancel={() => setEditing(false)}
              onSave={async (body) => {
                if (await patch(body)) {
                  setEditing(false);
                  toast.success(t("saved"));
                }
              }}
            />
          ) : (
            <dl className="grid gap-2.5 text-[15px]">
              <Row label={t("phone")} value={`+${c.phone}`} />
              {c.waName && c.waName !== c.savedName && <Row label={t("whatsappName")} value={c.waName} />}
              {c.email && <Row label={t("email")} value={c.email} />}
              <Row label={t("owner")} value={c.owner?.name ?? t("noOwner")} />
              {filledFields.map((d) => (
                <Row key={d.key} label={d.label} value={displayFieldValue(d, c.fields[d.key], tc("yes"), tc("no"))} />
              ))}
              {c.source && <Row label={t("source")} value={t(`sources.${c.source}`)} />}
              <Row label={t("added")} value={<LocalTime iso={c.createdAt} />} />
            </dl>
          )}
          {isAdmin && !editing && (
            <Button variant="ghost" className="mt-4 h-9 px-0 text-[15px] text-muted-foreground hover:bg-transparent hover:text-destructive" onClick={remove}>
              <Trash2 className="size-4" />
              {t("delete")}
            </Button>
          )}
        </Rail>

        <Rail title={tc("openTasks")}>
          {detail.tasks.length === 0 ? <p className="text-[15px] text-muted-foreground">{tc("noOpenTasks")}</p> : <TaskList tasks={detail.tasks} now={now} onChanged={reload} onEdit={setTask} compact />}
        </Rail>

        <Rail title={tc("deals")}>
          {detail.deals.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">{tc("noDeals")}</p>
          ) : (
            <ul className="divide-y">
              {detail.deals.map((d) => (
                <li key={d.id}>
                  <Link href={`/app/deals?pipeline=${d.pipelineId}&deal=${d.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 py-2.5 text-[15px]">
                    <span className="truncate font-semibold group-hover:underline">{d.title}</span>
                    <span className="narrow text-lg font-extrabold tabular-nums">{formatMoney(d.value, d.currency)}</span>
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span className="size-2 rounded-full" style={{ backgroundColor: d.stage.color }} />
                      {d.stage.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Rail>
      </div>

      {dealOpen && (
        <DealDialog
          open
          onOpenChange={setDealOpen}
          deal={null}
          pipelines={pipelines}
          members={members}
          meId={meId}
          currency={currency}
          contact={{ id: c.id, name: c.name, phone: c.phone }}
          onSaved={() => void reload()}
        />
      )}
      {task && (
        <TaskDialog
          key={task === "new" ? "new" : task.id}
          open
          onOpenChange={(o) => !o && setTask(null)}
          task={task === "new" ? null : task}
          members={members}
          meId={meId}
          contact={{ id: c.id, name: c.name, phone: c.phone }}
          onSaved={() => void reload()}
        />
      )}
      <StartChatDialog open={chatOpen} onOpenChange={setChatOpen} accounts={accounts} contact={c} />
    </div>
  );
}

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid content-start gap-2.5">
      <h2 className="text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** A part of the page hanging from a rail, like the order piles on the counter */
function Rail({ title, action, className, children }: { title: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("min-w-0", className)}>
      <div className="mb-4 flex items-baseline justify-between border-b-4 border-foreground pb-1">
        <h2 className="text-lg leading-tight font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6.75rem_minmax(0,1fr)] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words">{value}</dd>
    </div>
  );
}

function DetailsForm({
  contact,
  fields,
  members,
  onSave,
  onCancel,
}: {
  contact: ContactItem;
  fields: FieldDefItem[];
  members: Member[];
  onSave: (body: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations("contacts");
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setPending(true);
    await onSave({
      name: f.get("name") || null,
      phone: f.get("phone"),
      email: f.get("email") || null,
      ownerId: f.get("ownerId") || null,
      fields: fieldValuesFromForm(f, fields),
    });
    setPending(false);
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <Field id="name" label={t("name")} defaultValue={contact.savedName ?? ""} maxLength={100} placeholder={contact.waName ?? ""} />
      <Field id="phone" label={t("phone")} defaultValue={`+${contact.phone}`} required inputMode="tel" />
      <Field id="email" label={t("email")} type="email" defaultValue={contact.email ?? ""} maxLength={254} />
      <div className="grid gap-1.5">
        <Label htmlFor="ownerId">{t("owner")}</Label>
        <NativeSelect id="ownerId" name="ownerId" defaultValue={contact.owner?.id ?? ""}>
          <option value="">{t("noOwner")}</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      {fields.map((d) => (
        <div key={d.key} className="grid gap-1.5">
          <Label htmlFor={`field-${d.key}`}>{d.label}</Label>
          <FieldInput def={d} value={contact.fields[d.key]} />
        </div>
      ))}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {t("save")}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}

const openChat = (accountId: string, phone: string) => apiFetch<{ conversation: { id: string } }>("/api/inbox/conversations", { body: { accountId, phone: `+${phone}` } });

/** Opens (or creates) the chat with this contact on one of the workspace's numbers */
function StartChatDialog({
  open,
  onOpenChange,
  accounts,
  contact,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accounts: Account[];
  contact: ContactItem;
}) {
  const t = useTranslations("contacts");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const accountId = String(new FormData(e.currentTarget).get("accountId") ?? "");
    setPending(true);
    const res = await openChat(accountId, contact.phone);
    setPending(false);
    if (!res.ok) return setError(res.error);
    router.push(`/app/inbox?c=${res.data!.conversation.id}`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{t("messageTitle", { name: contact.name })}</DialogTitle>
            <DialogDescription>{t("messageText")}</DialogDescription>
          </DialogHeader>
          <FormMessage type="error">{error}</FormMessage>
          <div className="grid gap-1.5">
            <Label htmlFor="accountId">{t("fromNumber")}</Label>
            <NativeSelect id="accountId" name="accountId">
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                  {a.phone ? ` (+${a.phone})` : ""}
                </option>
              ))}
            </NativeSelect>
          </div>
          {contact.optedOut && <p className="text-sm text-destructive">{t("optedOutWarning")}</p>}
          <Button type="submit" disabled={pending}>
            {t("openChat")}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
