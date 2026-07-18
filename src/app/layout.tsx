import type { Metadata } from "next";

import { QueryProvider } from "@/components/providers/QueryProvider";
import { env } from "@/lib/env";

import "./globals.css";

export const metadata: Metadata = {
  title: `${env.NEXT_PUBLIC_APP_NAME} | API Key Portal`,
  description: "Production-style API key management portal with scopes, rotation, rate limits, and audit logs."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
