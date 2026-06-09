import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/layout/AppShell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LinkedIn AI Automator",
  description:
    "Autonomous AI Research & LinkedIn Content Creator — Generate and publish premium AI-driven content to your LinkedIn profile.",
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} font-sans antialiased bg-surface min-h-screen`}
      >
        {/* Global ambient background effects */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          {/* Top-right glow */}
          <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-violet-600/[0.04] rounded-full blur-[120px]" />
          {/* Bottom-left glow */}
          <div className="absolute -bottom-40 -left-40 w-[500px] h-[500px] bg-blue-600/[0.04] rounded-full blur-[120px]" />
          {/* Center subtle glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] bg-cyan-600/[0.02] rounded-full blur-[150px]" />
        </div>

        {/* Content */}
        <div className="relative z-10">
          <AppShell>{children}</AppShell>
        </div>
      </body>
    </html>
  );
}
