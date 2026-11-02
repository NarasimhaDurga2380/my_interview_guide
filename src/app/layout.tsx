import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { auth } from "@/lib/auth/server";
import { SignOutButton } from "@/components/auth-status";
import { NavControls } from "@/components/nav-controls";
import { PwaInstallBanner } from "@/components/pwa-install-banner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Interview Field Guide",
  description: "A personal field guide for interview preparation and daily learning.",
  applicationName: "Interview Field Guide",
  appleWebApp: {
    capable: true,
    title: "Interview Guide",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=20261102", type: "image/x-icon" },
      { url: "/interview-guide-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/interview-guide-apple.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f172a",
};

// Server Components calling auth.getSession() must be rendered dynamically.
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { data: session } = await auth.getSession();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f7f6f2]">
        <div className="sticky top-0 z-50">
          <PwaInstallBanner />
          {session?.user && (
            <div className="flex flex-col gap-2 border-b border-slate-200 bg-[#f7f6f2] px-4 py-2 text-sm text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between md:gap-4 md:px-10">
              <NavControls />
              <div className="flex min-w-0 items-center justify-between gap-4 md:justify-end">
                <span className="truncate">{session.user.email}</span>
                <SignOutButton />
              </div>
            </div>
          )}
        </div>
        {children}
      </body>
    </html>
  );
}
