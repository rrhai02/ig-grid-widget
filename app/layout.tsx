import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Instagram Feed Preview",
  description: "Live Notion Content Calendar Grid Preview",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-white text-neutral-900 antialiased selection:bg-neutral-200">
        {children}
      </body>
    </html>
  );
}
