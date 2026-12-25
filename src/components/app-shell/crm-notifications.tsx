"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRealtime } from "@/lib/client/realtime";

interface TaskEvent {
  taskId: string;
  orgId: string;
  title: string;
  by?: string;
}

/** In-app pop-ups for new store orders, task reminders and tasks a teammate assigned to you (current workspace only) */
export function CrmNotifications({ orgId }: { orgId: string }) {
  const t = useTranslations("crm");
  const tc = useTranslations("counter");
  const router = useRouter();
  const open = { label: t("open"), onClick: () => router.push("/app/tasks") };

  useRealtime<TaskEvent>("task.reminder", (ev) => {
    if (ev.orgId !== orgId) return;
    toast(t("reminderToast"), { description: ev.title, action: open, duration: 15_000 });
  });
  useRealtime<TaskEvent>("task.assigned", (ev) => {
    if (ev.orgId !== orgId) return;
    toast(t("assignedToast", { name: ev.by ?? "" }), { description: ev.title, action: open });
  });
  useRealtime<{ orgId: string; orderNumber: number; name: string; total: string }>("store.order", (ev) => {
    if (ev.orgId !== orgId) return;
    toast.success(t("orderToast", { number: ev.orderNumber, total: ev.total }), { description: ev.name, action: { label: t("open"), onClick: () => router.push("/app/store") }, duration: 15_000 });
  });
  useRealtime<{ orgId: string; orderNumber: number; name: string; total: string }>("store.payment", (ev) => {
    if (ev.orgId !== orgId) return;
    toast(tc("payment.toast", { number: ev.orderNumber, name: ev.name || tc("guest"), total: ev.total }), { action: { label: t("open"), onClick: () => router.push("/app/store") }, duration: 15_000 });
  });
  return null;
}
