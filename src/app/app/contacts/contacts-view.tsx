"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, Download, Filter, Plus, Search, SlidersHorizontal, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { ContactDialog } from "./contact-dialog";
import { Ledger, onCover, onCoverQuiet } from "@/components/crm/ledger";
import { LocalTime } from "@/components/crm/local-time";
import { NamePlate } from "@/components/crm/name-plate";
import type { ContactItem, FieldDefItem, Member, TagItem } from "@/components/crm/types";
import { NativeSelect } from "@/components/native-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/lib/client/api-client";
import { debounce, useRealtime } from "@/lib/client/realtime";
import { formatPrice } from "@/lib/store/format";
import { cn } from "@/lib/utils";

type Consent = "" | "opted_in" | "opted_out" | "unknown";
type BulkAction = "add_tag" | "remove_tag" | "set_owner" | "opt_in" | "opt_out" | "delete";

export function ConsentBadge({ c }: { c: Pick<ContactItem, "optedOut" | "optedInAt"> }) {
  const t = useTranslations("contacts");
  if (c.optedOut) return <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-red-700"><X className="size-4" />{t("consent.opted_out")}</span>;
  if (c.optedInAt) return <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-[#0a6437]"><Check className="size-4" />{t("consent.opted_in")}</span>;
  return <span className="whitespace-nowrap text-muted-foreground">{t("consent.unknown")}</span>;
}

export function TagChips({ tags, max = 3 }: { tags: TagItem[]; max?: number }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-0.5">
      {tags.slice(0, max).map((tag) => (
        <span key={tag.id} className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
          {tag.name}
        </span>
      ))}
      {tags.length > max && <span className="text-muted-foreground">+{tags.length - max}</span>}
    </div>
  );
}

/** "2 orders ₹2,997", with a yellow mark while one of them waits */
function Bought({ orders, currency }: { orders: ContactItem["orders"]; currency: string }) {
  const t = useTranslations("contacts");
  if (!orders) return <span className="text-muted-foreground">{t("firstOrder")}</span>;
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span className="narrow text-xl leading-tight font-extrabold tabular-nums">{formatPrice(orders.spent, currency)}</span>
      <span className="text-muted-foreground">{t("ordersCount", { count: orders.count })}</span>
      {orders.waiting > 0 && <span className="rounded-sm bg-[#ffd233] px-1.5 text-[13px] leading-[1.45] font-bold text-[#1b1a17]">{t("waitingFilter")}</span>}
    </span>
  );
}

export function ContactsView({
  tags,
  segments,
  members,
  fields,
  hasShop,
  meId,
  isAdmin,
  initialSegmentId,
  initialTagId,
}: {
  tags: TagItem[];
  segments: { id: string; name: string }[];
  members: Member[];
  fields: FieldDefItem[];
  hasShop: boolean;
  meId: string;
  isAdmin: boolean;
  initialSegmentId: string;
  initialTagId: string;
}) {
  const t = useTranslations("contacts");
  const router = useRouter();
  const [q, setQ] = useState("");
  const [tagId, setTagId] = useState(initialTagId);
  const [segmentId, setSegmentId] = useState(initialSegmentId);
  const [consent, setConsent] = useState<Consent>("");
  const [ownerId, setOwnerId] = useState("");
  const [orders, setOrders] = useState<"" | "any" | "new">("");
  const [currency, setCurrency] = useState("INR");
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [total, setTotal] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [allMatching, setAllMatching] = useState(false);
  const [creating, setCreating] = useState(false);
  const [bulk, setBulk] = useState<BulkAction | null>(null);
  const [showFilters, setShowFilters] = useState(!!(initialSegmentId || initialTagId));

  const query = useMemo(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (tagId) p.set("tagId", tagId);
    if (segmentId) p.set("segmentId", segmentId);
    if (consent) p.set("consent", consent);
    if (ownerId) p.set("ownerId", ownerId);
    if (orders) p.set("orders", orders);
    return p;
  }, [q, tagId, segmentId, consent, ownerId, orders]);
  const queryString = query.toString();

  const load = useCallback(async () => {
    const res = await apiFetch<{ contacts: ContactItem[]; currency: string | null; total: number; nextCursor: string | null }>(`/api/contacts?${queryString}`);
    setLoading(false);
    if (!res.ok || !res.data) return setError(res.error);
    setError(null);
    setContacts(res.data.contacts);
    setCurrency(res.data.currency ?? "INR");
    setTotal(res.data.total);
    setNextCursor(res.data.nextCursor);
  }, [queryString]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSelected(new Set());
      setAllMatching(false);
      void load();
    }, q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, q]);

  const refresh = useMemo(() => debounce(() => void load(), 500), [load]);
  useRealtime("contacts.changed", refresh);
  useRealtime("contact.updated", refresh);
  useRealtime("store.order", refresh);
  useRealtime("store.order_moved", refresh);

  async function loadMore() {
    if (!nextCursor) return;
    const res = await apiFetch<{ contacts: ContactItem[]; nextCursor: string | null }>(`/api/contacts?${queryString}&cursor=${nextCursor}`);
    if (!res.ok || !res.data) return;
    setContacts((prev) => [...prev, ...res.data!.contacts.filter((c) => !prev.some((p) => p.id === c.id))]);
    setNextCursor(res.data.nextCursor);
  }

  const pageIds = contacts.map((c) => c.id);
  const pageAllSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const selectionCount = allMatching ? total : selected.size;
  const filtersActive = !!(tagId || segmentId || consent || ownerId);

  function toggle(id: string, on: boolean) {
    setAllMatching(false);
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function runBulk(action: BulkAction, extra: { tag?: string; ownerId?: string | null } = {}): Promise<void> {
    const target = allMatching ? { query: Object.fromEntries(query) } : { ids: [...selected] };
    const res = await apiFetch<{ affected: number }>("/api/contacts/bulk", { body: { action, ...target, ...extra } });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    toast.success(t("bulkDone", { count: res.data!.affected }));
    setBulk(null);
    setSelected(new Set());
    setAllMatching(false);
    if (extra.tag) router.refresh(); // new tags appear in the filter
    void load();
  }

  function confirmBulk(action: BulkAction) {
    if (action === "delete" && !confirm(t("confirmBulkDelete", { count: selectionCount }))) return;
    if (action === "opt_in" && !confirm(t("confirmBulkOptIn", { count: selectionCount }))) return;
    void runBulk(action);
  }

  const cover = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="min-w-0 flex-1 basis-full sm:basis-0">
        <h1 className="text-3xl leading-none font-semibold sm:text-4xl">{t("title")}</h1>
        <p className="mt-1.5 text-base text-white/85">{loading ? t("loading") : t("count", { count: total })}</p>
      </div>
      <div className="flex gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" className={onCoverQuiet} />}>
            {t("more")}
            <ChevronDown className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem className="h-10 text-[15px]" onClick={() => router.push("/app/contacts/segments")}>
              <Filter className="size-4" />
              {t("segments")}
            </DropdownMenuItem>
            {isAdmin && (
              <>
                <DropdownMenuItem className="h-10 text-[15px]" onClick={() => router.push("/app/contacts/import")}>
                  <Upload className="size-4" />
                  {t("import")}
                </DropdownMenuItem>
                <DropdownMenuItem className="h-10 text-[15px]" render={<a href={`/api/contacts/export?${queryString}`} download />}>
                  <Download className="size-4" />
                  {t("export")}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button className={onCover} onClick={() => setCreating(true)}>
          <Plus className="size-5" />
          {t("new")}
        </Button>
      </div>
    </div>
  );
  const picked = (id: string) => allMatching || selected.has(id);

  return (
    <div className="grid gap-4">
      <Ledger cover={cover}>
      <div className="grid gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:min-w-56">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="h-11 ps-10 text-base md:text-base" aria-label={t("search")} />
        </div>
        {hasShop && (
          <div className="order-last flex basis-full gap-1 rounded-md bg-muted p-1 sm:order-none sm:basis-auto" role="group" aria-label={t("orders")}>
            {([["", "everyone"], ["any", "boughtFilter"], ["new", "waitingFilter"]] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={orders === value}
                onClick={() => setOrders(value)}
                className={cn("h-9 flex-auto rounded px-1.5 text-[15px] font-semibold whitespace-nowrap transition-colors sm:px-3", orders === value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >
                {t(label)}
              </button>
            ))}
          </div>
        )}
        <Button variant="outline" className={cn("h-11 px-3 text-[15px] font-semibold", filtersActive && "border-foreground")} onClick={() => setShowFilters((s) => !s)} aria-expanded={showFilters} aria-label={t("filters")}>
          <SlidersHorizontal className="size-5" />
          <span className="hidden sm:inline">{t("filters")}</span>
        </Button>
      </div>
      {showFilters && (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <NativeSelect className="h-11 text-base" aria-label={t("segment")} value={segmentId} onChange={(e) => setSegmentId(e.target.value)}>
            <option value="">{t("anySegment")}</option>
            {segments.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect className="h-11 text-base" aria-label={t("tag")} value={tagId} onChange={(e) => setTagId(e.target.value)}>
            <option value="">{t("anyTag")}</option>
            {tags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect className="h-11 text-base" aria-label={t("consentLabel")} value={consent} onChange={(e) => setConsent(e.target.value as Consent)}>
            <option value="">{t("anyConsent")}</option>
            <option value="opted_in">{t("consent.opted_in")}</option>
            <option value="unknown">{t("consent.unknown")}</option>
            <option value="opted_out">{t("consent.opted_out")}</option>
          </NativeSelect>
          <NativeSelect className="h-11 text-base" aria-label={t("owner")} value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
            <option value="">{t("anyOwner")}</option>
            <option value={meId}>{t("ownedByMe")}</option>
            <option value="none">{t("noOwner")}</option>
            {members
              .filter((m) => m.id !== meId)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </NativeSelect>
          {filtersActive && (
            <Button
              variant="ghost"
              size="sm"
              className="justify-self-start"
              onClick={() => {
                setTagId("");
                setSegmentId("");
                setConsent("");
                setOwnerId("");
              }}
            >
              <X />
              {t("clearFilters")}
            </Button>
          )}
        </div>
      )}

      </div>

      {selectionCount > 0 && (
        <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2 border-t bg-accent p-3">
          <span className="px-1 text-base font-bold">{t("selected", { count: selectionCount })}</span>
          {pageAllSelected && !allMatching && total > contacts.length && (
            <Button variant="link" className="text-[15px]" onClick={() => setAllMatching(true)}>
              {t("selectAllMatching", { count: total })}
            </Button>
          )}
          <div className="ms-auto flex flex-wrap gap-1">
            <Button variant="outline" className="h-9 px-3 text-[15px]" onClick={() => setBulk("add_tag")}>
              {t("bulk.add_tag")}
            </Button>
            <Button variant="outline" className="h-9 px-3 text-[15px]" onClick={() => setBulk("remove_tag")}>
              {t("bulk.remove_tag")}
            </Button>
            <Button variant="outline" className="h-9 px-3 text-[15px]" onClick={() => setBulk("set_owner")}>
              {t("bulk.set_owner")}
            </Button>
            <Button variant="outline" className="h-9 px-3 text-[15px]" onClick={() => confirmBulk("opt_out")}>
              {t("bulk.opt_out")}
            </Button>
            {isAdmin && (
              <>
                <Button variant="outline" className="h-9 px-3 text-[15px]" onClick={() => confirmBulk("opt_in")}>
                  {t("bulk.opt_in")}
                </Button>
                <Button variant="destructive" className="h-9 px-3 text-[15px]" onClick={() => confirmBulk("delete")}>
                  {t("bulk.delete")}
                </Button>
              </>
            )}
            <Button variant="ghost" size="icon-lg" aria-label={t("clearSelection")} onClick={() => (setSelected(new Set()), setAllMatching(false))}>
              <X />
            </Button>
          </div>
        </div>
      )}

      {error && <p className="ledger-row px-4 py-10 text-center text-base text-destructive">{error}</p>}
      {!error && !loading && contacts.length === 0 && (
        <div className="ledger-row grid justify-items-center gap-4 px-6 py-12 text-center text-base text-muted-foreground">
          <p className="max-w-md">{q || filtersActive || orders ? t("noMatches") : t("empty")}</p>
          {!q && !filtersActive && !orders && isAdmin && (
            <Link href="/app/contacts/import" className={cn(buttonVariants(), "h-11 px-4 text-[15px]")}>
              <Upload className="size-5" />
              {t("importFirst")}
            </Link>
          )}
        </div>
      )}
      {contacts.length > 0 && (
        <>
          {/* Ruled page on wide screens */}
          <table className="ledger-ruled hidden w-full text-[15px] md:table">
            <thead className="text-start text-sm text-muted-foreground">
              <tr className="[&>th]:py-2.5 [&>th]:text-start [&>th]:font-semibold">
                <th className="w-[4.75rem] ps-5">
                  <Checkbox
                    checked={pageAllSelected}
                    onCheckedChange={(v) => {
                      setAllMatching(false);
                      setSelected(v ? new Set(pageIds) : new Set());
                    }}
                    aria-label={t("selectPage")}
                  />
                </th>
                <th>{t("customer")}</th>
                {hasShop && <th>{t("bought")}</th>}
                <th>{t("tags")}</th>
                <th className="hidden xl:table-cell">{t("owner")}</th>
                <th className="hidden lg:table-cell">{t("consentLabel")}</th>
                <th className="hidden pe-4 xl:table-cell">{t("added")}</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id} className={cn("ledger-row relative transition-colors hover:bg-accent/50 [&>td]:py-2.5 [&>td]:pe-4", picked(c.id) && "bg-accent")}>
                  <td className="relative z-10 ps-5">
                    <Checkbox checked={picked(c.id)} onCheckedChange={(v) => toggle(c.id, !!v)} aria-label={t("selectContact", { name: c.name })} />
                  </td>
                  <td className="max-w-72">
                    <div className="flex items-center gap-3">
                      <NamePlate name={c.name} phone={c.phone} size="sm" />
                      <div className="min-w-0">
                        {/* The whole line opens the person */}
                        <Link href={`/app/contacts/${c.id}`} className="block truncate text-[17px] leading-tight font-bold after:absolute after:inset-0">
                          {c.name}
                        </Link>
                        <span className="text-muted-foreground tabular-nums">+{c.phone}</span>
                      </div>
                    </div>
                  </td>
                  {hasShop && <td><Bought orders={c.orders} currency={currency} /></td>}
                  <td><TagChips tags={c.tags} /></td>
                  <td className="hidden whitespace-nowrap xl:table-cell">{c.owner?.name ?? <span className="text-muted-foreground">{t("noOwner")}</span>}</td>
                  <td className="hidden lg:table-cell"><ConsentBadge c={c} /></td>
                  <td className="hidden whitespace-nowrap text-muted-foreground xl:table-cell"><LocalTime iso={c.createdAt} options={{ day: "numeric", month: "short", year: "numeric" }} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* The same page on phones */}
          <ul className="ledger-ruled md:hidden" style={{ "--margin": "3rem" } as React.CSSProperties}>
            {contacts.map((c) => (
              <li key={c.id} className={cn("ledger-row flex items-center gap-3 py-3 ps-4 pe-3", picked(c.id) && "bg-accent")}>
                <Checkbox className="me-4" checked={picked(c.id)} onCheckedChange={(v) => toggle(c.id, !!v)} aria-label={t("selectContact", { name: c.name })} />
                <Link href={`/app/contacts/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <NamePlate name={c.name} phone={c.phone} />
                  <span className="grid min-w-0 flex-1 gap-0.5 text-[15px]">
                    <span className="truncate text-[17px] leading-tight font-bold">{c.name}</span>
                    {c.orders ? <Bought orders={c.orders} currency={currency} /> : <span className="text-muted-foreground tabular-nums">+{c.phone}</span>}
                    {c.tags.length > 0 && <TagChips tags={c.tags} max={2} />}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      </Ledger>
      {nextCursor && (
        <Button variant="outline" className="h-11 justify-self-center px-5 text-[15px] font-semibold" onClick={loadMore}>
          {t("loadMore")}
        </Button>
      )}

      {creating && (
        <ContactDialog
          open
          onOpenChange={setCreating}
          fields={fields}
          members={members}
          meId={meId}
          onSaved={(c) => router.push(`/app/contacts/${c.id}`)}
        />
      )}

      <BulkDialog action={bulk} tags={tags} members={members} count={selectionCount} onClose={() => setBulk(null)} onRun={runBulk} />
    </div>
  );
}

function BulkDialog({
  action,
  tags,
  members,
  count,
  onClose,
  onRun,
}: {
  action: BulkAction | null;
  tags: TagItem[];
  members: Member[];
  count: number;
  onClose: () => void;
  onRun: (action: BulkAction, extra: { tag?: string; ownerId?: string | null }) => Promise<void>;
}) {
  const t = useTranslations("contacts");
  const [pending, setPending] = useState(false);
  const open = action === "add_tag" || action === "remove_tag" || action === "set_owner";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setPending(true);
    if (action === "set_owner") await onRun(action, { ownerId: (f.get("ownerId") as string) || null });
    else await onRun(action!, { tag: String(f.get("tag") ?? "").trim() });
    setPending(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4" key={action ?? "none"}>
          <DialogHeader>
            <DialogTitle>{action ? t(`bulk.${action}`) : ""}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{t("bulkAppliesTo", { count })}</p>
          {action === "set_owner" ? (
            <div className="grid gap-1.5">
              <Label htmlFor="ownerId">{t("owner")}</Label>
              <NativeSelect id="ownerId" name="ownerId">
                <option value="">{t("noOwner")}</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
          ) : (
            <div className="grid gap-1.5">
              <Label htmlFor="bulk-tag">{t("tag")}</Label>
              {action === "remove_tag" ? (
                <NativeSelect id="bulk-tag" name="tag" required>
                  {tags.map((tag) => (
                    <option key={tag.id} value={tag.name}>
                      {tag.name}
                    </option>
                  ))}
                </NativeSelect>
              ) : (
                <>
                  <Input id="bulk-tag" name="tag" list="bulk-tag-list" required maxLength={30} placeholder={t("tagPlaceholder")} autoFocus />
                  <datalist id="bulk-tag-list">
                    {tags.map((tag) => (
                      <option key={tag.id} value={tag.name} />
                    ))}
                  </datalist>
                </>
              )}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button type="submit" disabled={pending}>
              {t("apply")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
