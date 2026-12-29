"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/client/api-client";

/** One-click "Manage Shop" button using existing Super Admin impersonation API */
export function ManageShopButton({ orgId }: { orgId: string }) {
  const [busy, setBusy] = useState(false);

  async function openShop() {
    setBusy(true);
    const res = await apiFetch<{ redirect: string }>(`/api/admin/workspaces/${orgId}/impersonate`, { body: {} });
    setBusy(false);
    if (!res.ok) return toast.error(res.error);
    window.location.assign(res.data?.redirect || "/app/store");
  }

  return (
    <button
      type="button"
      onClick={openShop}
      disabled={busy}
      className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-white px-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
    >
      <Eye className="size-3.5" /> {busy ? "Opening…" : "Manage"}
    </button>
  );
}
