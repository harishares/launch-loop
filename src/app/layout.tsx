import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "LaunchLoop — Where Ideas Find Their People",
  description:
    "Connect Skills. Build Teams. Launch Ideas. AI-powered startup ecosystem, matchmaking, ANGEL/JUDGE/GUIDE startup engine, and execution workspace.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="ll-ambient-bg min-h-screen antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
