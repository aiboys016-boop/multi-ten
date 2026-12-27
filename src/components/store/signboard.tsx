import { boardVars } from "@/lib/store/theme";
import { cn } from "@/lib/utils";

/** Letters that take up width; Hindi vowel signs sit on their letter */
const widthOf = (name: string) => name.replace(/\p{M}/gu, "").length;

/** The painted board over a shop: its name lettered as large as the board allows */
export function Signboard({
  name,
  color,
  as: Name = "p",
  size = "lg",
  className,
  children,
}: {
  name: string;
  color?: string | null;
  as?: "h1" | "p";
  size?: "lg" | "sm";
  className?: string;
  children?: React.ReactNode;
}) {
  const width = widthOf(name);
  // Long names go on two lines, in narrower letters
  const twoLines = width > 20;
  const perLine = Math.max(twoLines ? Math.ceil(width / 2) + 2 : width, 5);
  return (
    <div className={cn("signboard", size === "sm" && "signboard-sm", className)} style={boardVars(color)}>
      <div className="signboard-frame">
        <Name className={cn("signboard-name", perLine > 11 && "signboard-narrow", twoLines && "text-balance")} style={{ "--letters": perLine } as React.CSSProperties}>
          {name}
        </Name>
        {children}
      </div>
    </div>
  );
}
