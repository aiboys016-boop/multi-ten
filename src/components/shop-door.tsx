import Link from "next/link";
import { getBranding } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { Signboard } from "./store/signboard";

/** Sign-in and set-up pages: a shop front with the shutter half up and the form in the doorway */
export async function ShopDoor({ children, className }: { children: React.ReactNode; className?: string }) {
  const brand = await getBranding();
  return (
    <main className="flex min-h-dvh flex-col items-center bg-muted sm:justify-center sm:py-10">
      <div className={cn("w-full overflow-hidden sm:max-w-md sm:rounded-md sm:shadow-xl", className)}>
        <Link href="/" aria-label={brand.appName} className="block">
          {brand.logoUrl ? (
            <span className="flex justify-center bg-primary p-6">
              {/* eslint-disable-next-line @next/next/no-img-element -- uploaded logo of unknown size/host */}
              <img src={brand.logoUrl} alt={brand.appName} className="h-10 w-auto" />
            </span>
          ) : (
            <Signboard name={brand.appName} size="sm" />
          )}
        </Link>
        <div className="shutter h-14" aria-hidden />
        <div className="shutter-foot" aria-hidden />
        <div className="bg-card p-2 [&_[data-slot=button]]:h-11 [&_[data-slot=button]]:text-base [&_[data-slot=card-footer]]:border-0 [&_[data-slot=card-footer]]:bg-transparent [&_[data-slot=card-title]]:text-2xl [&_[data-slot=card-title]]:font-bold [&_[data-slot=card]]:ring-0 [&_[data-slot=input]]:h-11 [&_[data-slot=input]]:text-base">{children}</div>
      </div>
    </main>
  );
}
