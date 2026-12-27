/**
 * Colours a shop can paint its board in (named under `board` in the messages). `board`, `ink` and `shade` are the signboard, its lettering
 * and the block shadow behind the letters; `accent` is the button colour on white (4.5:1 with `onAccent`).
 */
export const BOARDS = {
  neel: { board: "#14429b", ink: "#ffd233", shade: "#c4202f", accent: "#14429b", onAccent: "#ffffff" },
  lal: { board: "#bd1c2b", ink: "#ffffff", shade: "#5c0913", accent: "#b01826", onAccent: "#ffffff" },
  haldi: { board: "#f7b500", ink: "#1b1a17", shade: "#ffffff", accent: "#1b1a17", onAccent: "#ffd233" },
  hara: { board: "#0b5a3a", ink: "#ffe58a", shade: "#04271a", accent: "#0b5a3a", onAccent: "#ffffff" },
  rani: { board: "#b0125b", ink: "#ffffff", shade: "#4c0526", accent: "#a80f56", onAccent: "#ffffff" },
  kajal: { board: "#1c2226", ink: "#ffffff", shade: "#df4a1f", accent: "#1c2226", onAccent: "#ffffff" },
} as const;

export type BoardColor = keyof typeof BOARDS;
export const BOARD_COLORS = Object.keys(BOARDS) as [BoardColor, ...BoardColor[]];
export const DEFAULT_BOARD: BoardColor = "neel";

export const boardOf = (color: string | null | undefined) => BOARDS[(color ?? "") as BoardColor] ?? BOARDS[DEFAULT_BOARD];

/** CSS variables that paint everything inside an element in the shop's colour, buttons included */
export function boardVars(color: string | null | undefined) {
  const b = boardOf(color);
  return { "--board": b.board, "--board-ink": b.ink, "--board-shade": b.shade, "--primary": b.accent, "--primary-foreground": b.onAccent, "--ring": b.accent } as React.CSSProperties;
}

// What a visitor painted on the landing page, picked up again when the workspace and store are created
export const DRAFT_SHOP_KEY = "shop-draft";
