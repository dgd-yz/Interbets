import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Figtree } from "next/font/google";
import Link from "next/link";
import { ThemeProvider } from "next-themes";
import { Suspense } from "react";
import { AuthProvider } from "@/components/auth-provider";
import { BottomNav } from "@/components/bottom-nav";
import { InstallButton, InstallProvider } from "@/components/install-prompt";
import { RegisterSw } from "@/components/register-sw";
import { ThemeToggle } from "@/components/theme-toggle";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });
const bigShoulders = Big_Shoulders({ variable: "--font-big-shoulders", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Interbets",
  description: "Palpites do interclasse",
  applicationName: "Interbets",
  appleWebApp: { capable: true, title: "Interbets", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#06301f" },
    { media: "(prefers-color-scheme: dark)", color: "#020e09" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${figtree.variable} ${bigShoulders.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <a href="#conteudo" className="fixed left-2 top-2 z-50 -translate-y-20 rounded-lg bg-whistle px-3 py-2 font-bold text-whistle-foreground focus:translate-y-0">
            Ir para o conteúdo
          </a>
          <AuthProvider>
            <InstallProvider>
              <header className="sticky top-0 z-20 bg-pitch pt-[env(safe-area-inset-top)] text-white">
                <div className="mx-auto flex h-14 max-w-xl items-center justify-between gap-2 px-4">
                  <Link href="/" className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/icon-192.png" alt="" width={30} height={30} className="rounded-lg" />
                    <span className="font-display text-2xl font-black tracking-tight">Interbets</span>
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <InstallButton />
                    <ThemeToggle />
                  </div>
                </div>
              </header>
              <main id="conteudo" className="mx-auto w-full max-w-xl flex-1 px-4 pb-28 pt-5">
                {children}
              </main>
              <Suspense fallback={null}>
                <BottomNav />
              </Suspense>
              <RegisterSw />
            </InstallProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
