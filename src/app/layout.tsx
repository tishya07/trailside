import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trailside Lessons",
  description: "Turn a local trail into a standards-aligned outdoor science lesson.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&family=Caveat:wght@500&display=swap"
        />
      </head>
      <body className="min-h-screen antialiased">
        {/* Pages read the URL (lesson and student ids) at request time, so they stream in under Suspense. */}
        <Suspense fallback={<p className="p-8 text-lg">Loading…</p>}>{children}</Suspense>
      </body>
    </html>
  );
}
