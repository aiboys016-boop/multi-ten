import { cn } from "@/lib/utils";

/** The red cloth cover of a shop's bahi khata, sewn along its edges, with the pages under it */
export function Ledger({ cover, children, className }: { cover: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("ledger", className)}>
      <div className="ledger-cover">{cover}</div>
      <div className="ledger-pages">{children}</div>
    </div>
  );
}

/** Buttons that sit on the red cloth */
export const onCover = "h-11 border-0 bg-white px-4 text-[15px] font-bold text-[#7d0f1b] hover:bg-white/90 aria-expanded:bg-white/90 aria-expanded:text-[#7d0f1b]";
export const onCoverQuiet = "h-11 border-2 border-white/45 bg-transparent px-3.5 text-[15px] font-bold text-white hover:bg-white/15 hover:text-white aria-expanded:bg-white/15 aria-expanded:text-white";
