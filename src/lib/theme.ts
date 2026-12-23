/** 界面主题：精简为素纸、松烟、砚墨三套学术主题，支持跟随系统 */

/** 每套主题的色阶条（页面底、次底、主强调、次强调、主文字） */
export const THEMES = [
  { id: "system", label: "跟随系统", tone: "auto", ramp: ["#faf9f6", "#8e2c28", "#1c1f24", "#d2766b", "#101215"] },
  { id: "light", label: "素纸", tone: "light", ramp: ["#faf9f6", "#f3f1ec", "#8e2c28", "#3d5266", "#18181b"] },
  { id: "pine", label: "松烟", tone: "light", ramp: ["#f3f5f2", "#e9ede8", "#2c5a48", "#465d70", "#151e1a"] },
  { id: "dark", label: "砚墨", tone: "dark", ramp: ["#101215", "#1c1f24", "#d2766b", "#8fa6bf", "#ecece8"] },
] as const;

export type ThemePref = (typeof THEMES)[number]["id"];
export type ResolvedTheme = Exclude<ThemePref, "system">;

export const THEME_KEY = "fm-theme";
export const THEME_EVENT = "fm:themechange";

/** 深色底的主题 */
export const DARK_THEMES: ReadonlySet<ResolvedTheme> = new Set(["dark"]);

/** 浏览器地址栏颜色，与各主题 --bg 一致 */
export const THEME_COLOR: Record<ResolvedTheme, string> = {
  light: "#faf9f6",
  pine: "#f3f5f2",
  dark: "#101215",
};

/** 旧主题平滑迁移到三套学术主题 */
const LEGACY: Record<string, ThemePref> = {
  sepia: "light",
  sakura: "light",
  macaron: "pine",
  green: "pine",
  navy: "dark",
  teal: "dark",
  dusk: "dark",
};

export function isThemePref(v: unknown): v is ThemePref {
  return THEMES.some((t) => t.id === v);
}

export function normalizeThemePref(v: unknown): ThemePref {
  if (typeof v === "string" && v in LEGACY) return LEGACY[v];
  return isThemePref(v) ? v : "system";
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): ResolvedTheme {
  return pref === "system" ? (systemDark ? "dark" : "light") : pref;
}

/** 首屏防闪烁脚本，写入 <head> */
export const THEME_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem(${JSON.stringify(THEME_KEY)});var L=${JSON.stringify(LEGACY)};if(L[p])p=L[p];if(${JSON.stringify(
  THEMES.map((t) => t.id),
)}.indexOf(p)<0)p="system";var t=p==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):p;var d=document.documentElement;d.dataset.theme=t;d.dataset.themePref=p;}catch(e){}})();`;
