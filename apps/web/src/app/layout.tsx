import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HopeNest AI 2.0 — Find support. Discover opportunity.",
  description:
    "A clearer, more trustworthy way to discover community support and opportunities.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
