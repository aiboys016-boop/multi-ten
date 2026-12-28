/**
 * Colours a shop can paint its board in (named under `board` in the messages). `board`, `ink` and `shade` are the signboard, its lettering
 * and the block shadow behind the letters; `accent` is the button colour on white (4.5:1 with `onAccent`).
 */
export const BOARDS = {
  atelier: { board: "#0c0a09", ink: "#fafaf9", shade: "#b49b67", accent: "#0c0a09", onAccent: "#fafaf9" },
  haldi: { board: "#8a6f3f", ink: "#fafaf9", shade: "#3f321b", accent: "#0c0a09", onAccent: "#fafaf9" },
  neel: { board: "#14429b", ink: "#ffd233", shade: "#c4202f", accent: "#14429b", onAccent: "#ffffff" },
  kesar: { board: "#d9480f", ink: "#ffffff", shade: "#7c2d12", accent: "#c2410c", onAccent: "#ffffff" },
  lal: { board: "#bd1c2b", ink: "#ffffff", shade: "#5c0913", accent: "#b01826", onAccent: "#ffffff" },
  gulab: { board: "#be123c", ink: "#ffe4e6", shade: "#4c0519", accent: "#be123c", onAccent: "#ffffff" },
  hara: { board: "#0b5a3a", ink: "#ffe58a", shade: "#04271a", accent: "#0b5a3a", onAccent: "#ffffff" },
  rani: { board: "#b0125b", ink: "#ffffff", shade: "#4c0526", accent: "#a80f56", onAccent: "#ffffff" },
  kajal: { board: "#1c2226", ink: "#ffffff", shade: "#b49b67", accent: "#0c0a09", onAccent: "#fafaf9" },
} as const;

export type BoardColor = keyof typeof BOARDS;
export const BOARD_COLORS = Object.keys(BOARDS) as [BoardColor, ...BoardColor[]];
export const DEFAULT_BOARD: BoardColor = "atelier";

export const boardOf = (color: string | null | undefined) => BOARDS[(color ?? "") as BoardColor] ?? BOARDS[DEFAULT_BOARD];

/** CSS variables that paint everything inside an element in the shop's colour, buttons and soft wash included */
export function boardVars(color: string | null | undefined) {
  const b = boardOf(color);
  return {
    "--board": b.board,
    "--board-ink": b.ink,
    "--board-shade": b.shade,
    "--board-soft": "#fafaf9",
    "--board-tint": "#f3ede3",
    "--primary": b.accent,
    "--primary-foreground": b.onAccent,
    "--ring": "#b49b67",
  } as React.CSSProperties;
}

// What a visitor painted on the landing page, picked up again when the workspace and store are created
export const DRAFT_SHOP_KEY = "shop-draft";
