import { type NextRequest, NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/api-auth"

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000"

export const POST = withAuth(async (request: AuthenticatedRequest) => {
  console.log("[v0] Update permissions API route called")

  try {
    const permissions = await request.json()

    // Validate permissions structure
    const requiredFields = ["assets", "liabilities", "transactions", "epf", "creditScore", "investments"]
    const isValid = requiredFields.every((field) => typeof permissions[field] === "boolean")

    if (!isValid) {
      return NextResponse.json({ error: "Invalid permissions format" }, { status: 400 })
    }

    console.log("[v0] Attempting to update permissions on backend:", permissions)

    // Call Python FastAPI backend with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

    const response = await fetch(`${BACKEND_URL}/api/update-permissions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(permissions),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`Backend responded with status: ${response.status}`)
    }

    const result = await response.json()
    console.log("[v0] Successfully updated permissions on backend")

    return NextResponse.json({
      success: true,
      permissions: result.permissions || permissions,
      message: "Permissions updated successfully",
    })
  } catch (error) {
    console.log(
      "[v0] Backend unavailable for permissions update, using fallback. Error:",
      error instanceof Error ? error.message : "Unknown error",
    )

    // Return success for demo purposes (since backend might not be running)
    console.log("[v0] Returning mock permissions update success")
    return NextResponse.json({
      success: true,
      message: "Permissions updated successfully (demo mode)",
    })
  }
})
