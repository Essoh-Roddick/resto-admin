import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { StepUpProvider } from "@/components/StepUp";

export const metadata: Metadata = {
  title: "Resto Admin",
  description: "Resto operations and admin dashboard",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <StepUpProvider>{children}</StepUpProvider>
        </AuthProvider>
      </body>
    </html>
  );
}