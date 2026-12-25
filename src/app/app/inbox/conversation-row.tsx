"use client";

import { useFormatter, useTranslations } from "next-intl";
import { NamePlate } from "@/components/crm/name-plate";
import { cn } from "@/lib/utils";
import type { ConversationItem } from "./types";

export function ConversationRow({ item, selected, showNumber, onSelect }: { item: ConversationItem; selected: boolean; showNumber: boolean; onSelect: () => void }) {
  const t = useTranslations("inbox");
  const format = useFormatter();
  const when = item.lastMessageAt ? new Date(item.lastMessageAt) : null;
  const sameDay = when && when.toDateString() === new Date().toDateString();
  const below = [showNumber && item.account.name, item.assignee?.name].filter(Boolean).join(", ");

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className={cn("flex w-full gap-3 border-b px-3 py-3 text-start transition-colors", selected ? "bg-accent" : "hover:bg-muted/70")}
    >
      <NamePlate name={item.contact.name} phone={item.contact.phone} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={cn("min-w-0 flex-1 truncate text-[17px] leading-tight", item.unreadCount ? "font-extrabold" : "font-semibold")}>{item.contact.name}</span>
          {when && <span className={cn("shrink-0 text-[13px] tabular-nums", item.unreadCount ? "font-bold text-[#0a6437]" : "text-muted-foreground")}>{sameDay ? format.dateTime(when, { hour: "numeric", minute: "2-digit" }) : format.dateTime(when, { day: "numeric", month: "short" })}</span>}
        </span>
        <span className="mt-0.5 flex items-center gap-2">
          <span className={cn("min-w-0 flex-1 truncate text-[15px]", item.unreadCount ? "text-foreground" : "text-muted-foreground")}>{item.lastMessagePreview ?? t("noMessages")}</span>
          {item.unreadCount > 0 && (
            <span className="flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full bg-[#0c7a43] px-1.5 text-[13px] font-bold text-white tabular-nums">
              {item.unreadCount > 99 ? "99+" : item.unreadCount}
            </span>
          )}
        </span>
        {(!!item.newOrders || item.contact.tags.length > 0 || below) && (
          <span className="mt-1 flex items-center gap-2 overflow-hidden text-[13px] whitespace-nowrap text-muted-foreground">
            {!!item.newOrders && <span className="shrink-0 rounded-sm bg-[#ffd233] px-1.5 leading-[1.45] font-bold text-[#1b1a17]">{t("newOrders", { count: item.newOrders })}</span>}
            {item.contact.tags.slice(0, 2).map((tag) => (
              <span key={tag.id} className="inline-flex shrink-0 items-center gap-1">
                <span className="size-2 rounded-full" style={{ backgroundColor: tag.color }} />
                {tag.name}
              </span>
            ))}
            {below && <span className="ms-auto truncate">{below}</span>}
          </span>
        )}
      </span>
    </button>
  );
}
