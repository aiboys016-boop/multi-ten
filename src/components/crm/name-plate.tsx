import { BOARD_COLORS, BOARDS } from "@/lib/store/theme";
import { cn } from "@/lib/utils";
import { initials } from "./format";

const SIZES = { sm: "size-10 text-base", md: "size-12 text-xl", lg: "size-16 text-3xl" };

/** A person's painted plate. The colour comes from their number, so it is the same on every page */
export function NamePlate({ name, phone, size = "md", className }: { name: string; phone: string; size?: keyof typeof SIZES; className?: string }) {
  let sum = 0;
  for (const d of phone) sum = (sum * 31 + d.charCodeAt(0)) % 9973;
  const b = BOARDS[BOARD_COLORS[sum % BOARD_COLORS.length]!];
  // Someone without a saved name is known by the end of their number
  const letters = /^\+?\d/.test(name) ? phone.slice(-2) : initials(name);
  return (
    <span
      aria-hidden
      className={cn("narrow flex shrink-0 items-center justify-center rounded-md pt-[0.08em] font-extrabold select-none", SIZES[size], className)}
      style={{ background: b.board, color: b.ink, textShadow: `0.05em 0.05em 0 ${b.shade}` }}
    >
      {letters}
    </span>
  );
}
