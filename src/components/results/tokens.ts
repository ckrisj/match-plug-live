// The member dashboard's light theme (matchp: src/redesign/tokens.ts). Keep in step with it.
export const TOKENS = {
  page: "#f5f6f8",
  surface: "#ffffff",
  surface2: "#ffffff",
  fill: "#e9ecf2",
  border: "rgba(20,24,33,.10)",
  text: "#141821",
  text2: "#4a5263",
  muted: "#6a7284",
  green: "#22d34b",
  onGreen: "#04110a",
  greenText: "#128a35",
  red: "#ff5d5d",
  onRed: "#04110a",
  redText: "#c62828",
  amberText: "#a35d00",
  vip: "#128a35",
  elite: "#4b63d9",
  eliteFill: "#7c93ff",
  free: "#4a5263",
  tintGreen: "rgba(34,211,75,.14)",
  tintRed: "rgba(255,93,93,.14)",
  tintAmber: "rgba(255,176,32,.14)",
  tintViolet: "rgba(124,147,255,.18)",
} as const;

export type Tokens = typeof TOKENS;
