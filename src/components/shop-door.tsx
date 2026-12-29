import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/brand";
import { getBranding } from "@/lib/settings";
import { cn } from "@/lib/utils";

/** Clean, calm auth & onboarding frame matching `/` and `/sell` (no retro metal shutter) */
export async function ShopDoor({ children, className }: { children: React.ReactNode; className?: string }) {
  const brand = await getBranding();
  return (
    <main className="flex min-h-dvh flex-col bg-background">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link prefetch={false} href="/" className="min-w-0 shrink-0">
          <Brand appName={brand.appName} logoUrl={brand.logoUrl} className="text-base font-extrabold tracking-tight sm:text-lg" />
        </Link>
        <Link prefetch={false} href="/" className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
          <ArrowLeft className="size-4" /> Home
        </Link>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        <div className={cn("w-full max-w-md rounded-xl border border-border bg-card p-2 shadow-sm sm:p-3 [&_[data-slot=button]]:h-11 [&_[data-slot=button]]:text-sm [&_[data-slot=button]]:font-semibold [&_[data-slot=card-footer]]:border-0 [&_[data-slot=card-footer]]:bg-transparent [&_[data-slot=card-title]]:text-2xl [&_[data-slot=card-title]]:font-bold [&_[data-slot=card]]:border-0 [&_[data-slot=card]]:shadow-none [&_[data-slot=card]]:ring-0 [&_[data-slot=input]]:h-11 [&_[data-slot=input]]:text-sm", className)}>
          {children}
        </div>
      </div>
    </main>
  );
}
