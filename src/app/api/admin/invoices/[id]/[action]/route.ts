import { NextResponse } from "next/server";
import { ApiError, clientIp, requireApiSuperAdmin, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { fulfilPayment } from "@/lib/billing/checkout";
import { db } from "@/lib/db";

/**
 * POST /api/admin/invoices/:id/mark-paid   confirm an offline payment (starts the plan)
 * POST /api/admin/invoices/:id/void        cancel an unpaid invoice
 */
export const POST = route<RouteContext<"/api/admin/invoices/[id]/[action]">>(async (req, ctx) => {
  const session = await requireApiSuperAdmin();
  const { id, action } = await ctx.params;
  const invoice = await db.invoice.findUnique({ where: { id }, include: { payments: { orderBy: { createdAt: "desc" } } } });
  if (!invoice) throw new ApiError(404, "Invoice not found.");
  if (invoice.status === "PAID") throw new ApiError(409, "This invoice is already paid.");
  if (invoice.status === "VOID") throw new ApiError(409, "This invoice was cancelled and cannot be modified.");

  if (action === "mark-paid") {
    // Prefer an offline REVIEW payment before any newer PENDING attempt so REVIEW rows never stay stuck
    const payment =
      invoice.payments.find((p) => p.status === "REVIEW") ??
      invoice.payments.find((p) => p.status === "PENDING") ??
      (await db.payment.create({ data: { invoiceId: id, orgId: invoice.orgId, gateway: "MANUAL", amount: invoice.total, currency: invoice.currency } }));
    if (!(await fulfilPayment(payment.id, {}))) throw new ApiError(409, "This payment was already processed.");
  } else if (action === "void") {
    await db.$transaction(async (tx) => {
      const cancelled = await tx.invoice.updateMany({ where: { id, status: "OPEN" }, data: { status: "VOID" } });
      if (!cancelled.count) throw new ApiError(409, "Only open invoices can be cancelled.");
      await tx.payment.updateMany({ where: { invoiceId: id, status: { in: ["PENDING", "REVIEW"] } }, data: { status: "FAILED", error: "Invoice cancelled by the platform admin." } });
    });
  } else {
    throw new ApiError(404, "Unknown action.");
  }
  await audit({ action: `admin.invoice.${action}`, orgId: invoice.orgId, userId: session.user.id, targetType: "invoice", targetId: id, meta: { number: invoice.number }, ip: clientIp(req) });
  return NextResponse.json({ ok: true });
});
