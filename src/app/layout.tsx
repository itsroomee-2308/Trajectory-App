import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Roomee — Your life. Your direction.",
  description:
    "An honest, data-backed forecast of where your life is heading — career, money, health, mind, relationships and purpose — and a roadmap to change it.",
};

export const viewport: Viewport = {
  themeColor: "#17202D",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-ivory text-navy">{children}</body>
    </html>
  );
}
