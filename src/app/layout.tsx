import type { Metadata, Viewport } from "next";
import Link from "next/link";
import AccountMenu from "@/components/AccountMenu";
import AccessCodeModal from "@/components/AccessCodeModal";
import BackButton from "@/components/BackButton";
import NavBar from "@/components/NavBar";
import { InstallButton, PwaRegister } from "@/components/Pwa";
import ThemePicker from "@/components/ThemePicker";
import Tutor from "@/components/Tutor";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const SITE_URL = process.env.URL || process.env.DEPLOY_PRIME_URL || "https://jusradix.netlify.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "法脉 刑法学",
    template: "%s | 法脉 刑法学",
  },
  description: "顺着具体争议，一路追到各家学说的根本分歧。覆盖六个法域的刑法学说史、先决问题图谱与案例剖析工具。",
  applicationName: "法脉 刑法学",
  appleWebApp: { capable: true, title: "法脉", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    siteName: "法脉 刑法学",
    title: "法脉 刑法学",
    description: "顺着具体争议，一路追到各家学说的根本分歧。",
  },
};

export const viewport: Viewport = { themeColor: "#faf9f6" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,600;1,6..72,400&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/@chinese-fonts/hwmct/dist/%E6%B1%87%E6%96%87%E6%98%8E%E6%9C%9D%E4%BD%93/result.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/lxgw-wenkai-screen-web/lxgwwenkaigbscreen/result.css"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen">
        <header className="glass-header sticky top-0 z-40">
          <div className="mx-auto flex h-14 max-w-5xl items-center gap-1.5 px-2.5 sm:gap-4 sm:px-4">
            <BackButton />
            <Link href="/" className="flex shrink-0 items-center gap-1.5 font-serif text-[16px] font-bold tracking-[0.06em] sm:gap-2.5 sm:text-[17px]">
              <span aria-hidden className="inline-block h-3.5 w-[3px] rounded-full bg-accent" />
              <span>法脉</span>
              <span className="hidden text-xs font-normal tracking-normal text-ink-3 sm:inline">刑法学</span>
            </Link>
            <NavBar />
            <ThemePicker />
            <AccountMenu />
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-24 pt-6">{children}</main>
        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-xs text-ink-3">
            <span>内容供学习研读，引用前请核对原始文献。</span>
            <div className="flex flex-wrap items-center gap-5">
              <Link href="/about/" className="hover:text-ink hover:underline">
                关于
              </Link>
              <Link href="/review/" className="hover:text-ink hover:underline">
                审核台
              </Link>
              <Link href="/feedback/" className="hover:text-ink hover:underline">
                纠错与建议
              </Link>
              <InstallButton />
            </div>
          </div>
        </footer>
        <Tutor />
        <AccessCodeModal />
        <PwaRegister />
      </body>
    </html>
  );
}
