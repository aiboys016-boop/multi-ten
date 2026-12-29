import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** App logo: the uploaded logo from branding settings, or a default mark + name */
export function Brand({ appName, logoUrl, className, tone = "light" }: { appName: string; logoUrl?: string | null; className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2 font-semibold", className)}>
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- buyer-uploaded logo of unknown size/host
        <img src={logoUrl} alt={appName} className="h-8 w-auto max-w-[140px] object-contain" />
      ) : (
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            tone === "dark"
              ? "bg-[#b49b67]/15 text-[#d8c49a] ring-1 ring-[#b49b67]/40"
              : "bg-primary text-primary-foreground",
          )}
        >
          <MessageCircle className="size-4" />
        </span>
      )}
      <span className="truncate">{appName}</span>
    </span>
  );
}
