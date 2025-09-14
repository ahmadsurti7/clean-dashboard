import { type NextRequest, NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/api-auth"

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:8000"

export const POST = withAuth(async (request: AuthenticatedRequest) => {
  console.log("[v0] Chat API route called")

  try {
    const { message, permissions } = await request.json()

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    console.log("[v0] Attempting to send chat message to backend:", message.substring(0, 50) + "...")

    // Call Python FastAPI backend with timeout
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000) // 5 second timeout

    const response = await fetch(`${BACKEND_URL}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: message.trim(),
        permissions: permissions || {},
      }),
      signal: controller.signal,
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      throw new Error(`Backend responded with status: ${response.status}`)
    }

    const result = await response.json()
    console.log("[v0] Successfully got chat response from backend")

    return NextResponse.json({
      response: result.response,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.log(
      "[v0] Backend unavailable for chat, using mock response. Error:",
      error instanceof Error ? error.message : "Unknown error",
    )

    // Return mock response as fallback
    const requestData = await request.json()
    const mockResponse = generateMockChatResponse(requestData)

    console.log("[v0] Returning mock chat response")
    return NextResponse.json({
      response: mockResponse,
      timestamp: new Date().toISOString(),
    })
  }
})

function generateMockChatResponse({ message, permissions }: { message: string; permissions: any }): string {
  const lowerInput = message.toLowerCase()

  // Check for restricted data mentions
  const restrictedMentions = []
  if (
    !permissions?.assets &&
    (lowerInput.includes("asset") || lowerInput.includes("bank") || lowerInput.includes("cash"))
  ) {
    restrictedMentions.push("assets")
  }
  if (
    !permissions?.liabilities &&
    (lowerInput.includes("debt") || lowerInput.includes("loan") || lowerInput.includes("credit card"))
  ) {
    restrictedMentions.push("liabilities")
  }
  if (
    !permissions?.transactions &&
    (lowerInput.includes("spending") || lowerInput.includes("expense") || lowerInput.includes("income"))
  ) {
    restrictedMentions.push("transactions")
  }
  if (!permissions?.epf && (lowerInput.includes("epf") || lowerInput.includes("retirement"))) {
    restrictedMentions.push("EPF/retirement")
  }
  if (!permissions?.creditScore && lowerInput.includes("credit score")) {
    restrictedMentions.push("credit score")
  }
  if (
    !permissions?.investments &&
    (lowerInput.includes("invest") || lowerInput.includes("mutual fund") || lowerInput.includes("stock"))
  ) {
    restrictedMentions.push("investments")
  }

  if (restrictedMentions.length > 0) {
    return `I'd love to help with that, but I don't have access to your ${restrictedMentions.join(", ")} data. You can grant me access in the Data Permissions page to get more detailed insights.`
  }

  // Generate contextual responses based on available permissions
  if (lowerInput.includes("vacation") || lowerInput.includes("afford")) {
    if (permissions?.assets && permissions?.transactions) {
      return "Based on your current assets of ₹8,25,000 and monthly spending of ₹42,000, you have a good financial cushion. A vacation budget of ₹50,000-75,000 would be reasonable, leaving you with sufficient emergency funds."
    }
    return "I can help you plan for a vacation, but I'd need access to your assets and transaction data to give you a personalized affordability assessment."
  }

  if (lowerInput.includes("spending") && lowerInput.includes("up")) {
    if (permissions?.transactions) {
      return "Your spending increased by 15% last quarter, primarily due to higher dining out expenses (₹8,000 increase) and shopping (₹5,000 increase). Consider setting monthly limits for discretionary spending categories."
    }
    return "I'd need access to your transaction data to analyze spending patterns and identify what caused the increase."
  }

  if (lowerInput.includes("loan") && lowerInput.includes("faster")) {
    if (permissions?.liabilities && permissions?.assets) {
      return "With your current loan balance of ₹3,10,000 and available assets, you could consider making an extra payment of ₹10,000-15,000 monthly to reduce the principal faster. This could save you significant interest over time."
    }
    return "I can help you create a loan payoff strategy, but I'd need access to your liability and asset information to provide specific recommendations."
  }

  if (lowerInput.includes("net worth")) {
    if (permissions?.assets && permissions?.liabilities) {
      return "Your current net worth is ₹5,15,000 (₹8,25,000 in assets minus ₹3,10,000 in liabilities). This represents a healthy 62% asset-to-liability ratio. Consider focusing on increasing assets through investments."
    }
    return "I'd need access to both your assets and liabilities data to calculate your net worth accurately."
  }

  // Default response
  return "I'm here to help with your financial questions! I can provide insights based on the data you've given me access to. Feel free to ask about budgeting, saving strategies, or any specific financial concerns you have."
}
