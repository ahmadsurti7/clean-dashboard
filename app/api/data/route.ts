import { type NextRequest, NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/api-auth"

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000"

export const GET = withAuth(async (request: AuthenticatedRequest) => {
  console.log("[v0] API route called, BACKEND_URL:", BACKEND_URL)

  try {
    // Get permissions from query params or headers
    const permissions = {
      assets: request.nextUrl.searchParams.get("assets") === "true",
      liabilities: request.nextUrl.searchParams.get("liabilities") === "true",
      transactions: request.nextUrl.searchParams.get("transactions") === "true",
      epf: request.nextUrl.searchParams.get("epf") === "true",
      creditScore: request.nextUrl.searchParams.get("creditScore") === "true",
      investments: request.nextUrl.searchParams.get("investments") === "true",
    }

    console.log("[v0] Attempting to fetch from backend with permissions:", permissions)

    // Call Python FastAPI backend with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

    const response = await fetch(`${BACKEND_URL}/api/data`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Permissions": JSON.stringify(permissions),
      },
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`Backend responded with status: ${response.status}`)
    }

    const data = await response.json()
    console.log("[v0] Successfully fetched data from backend")

    return NextResponse.json(data)
  } catch (error) {
    console.log(
      "[v0] Backend unavailable, using mock data. Error:",
      error instanceof Error ? error.message : "Unknown error",
    )

    // Return mock data as fallback
    const mockData = {
      assets: 825000,
      liabilities: 310000,
      monthlySpending: 42000,
      epfBalance: 1250000,
      creditScore: 750,
      investments: 450000,
      lastUpdated: new Date().toISOString(),
    }

    console.log("[v0] Returning mock data:", mockData)
    return NextResponse.json(mockData)
  }
})
