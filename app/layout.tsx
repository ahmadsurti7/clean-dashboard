import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import { ClerkProvider } from "@clerk/nextjs"
import { PermissionsProvider } from "@/hooks/use-permissions"
import { AuthErrorBoundary } from "@/components/auth-error-boundary"
import { Toaster } from "@/components/ui/toaster"
import "./globals.css"

export const metadata: Metadata = {
  title: "FinAI - AI-Powered Personal Finance Assistant",
  description: "Privacy-first AI financial dashboard with granular data permissions",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark">
        <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable}`}>
          <AuthErrorBoundary>
            <PermissionsProvider>
              <Suspense fallback={null}>{children}</Suspense>
              <Toaster />
            </PermissionsProvider>
          </AuthErrorBoundary>
          <Analytics />
        </body>
      </html>
    </ClerkProvider>
  )
}
