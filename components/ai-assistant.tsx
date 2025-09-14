"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { usePermissions } from "@/hooks/use-permissions"
import { useFinancialData } from "@/hooks/use-financial-data"

import { PaperAirplaneIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline"
import { SparklesIcon } from "@heroicons/react/24/solid"
import Link from "next/link"

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
  timestamp: Date
}

const getSuggestedPrompts = (financialData: any, financialProfile: any) => {
  const basePrompts = [
    "What's my current net worth?",
    "How is my spending this month?",
    "Give me financial advice based on my profile",
  ];

  const personalizedPrompts = [];

  if (financialProfile?.profileType === 'aggressive') {
    personalizedPrompts.push("Should I increase my investment risk?");
    personalizedPrompts.push("What alternative investments should I consider?");
  } else if (financialProfile?.profileType === 'conservative') {
    personalizedPrompts.push("How can I safely grow my savings?");
    personalizedPrompts.push("What are the best low-risk investments?");
  } else {
    personalizedPrompts.push("Should I invest more in mutual funds?");
    personalizedPrompts.push("How can I balance risk and returns?");
  }

  if (financialData?.creditScore && financialData.creditScore < 750) {
    personalizedPrompts.push("How can I improve my credit score?");
  }

  if (financialData?.epfBalance) {
    personalizedPrompts.push("Am I saving enough for retirement?");
  }

  return [...basePrompts, ...personalizedPrompts].slice(0, 6);
};

export function AIAssistant() {
  const { permissions } = usePermissions()
  const { data: financialData, profile: financialProfile } = useFinancialData()
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Check which permissions are restricted
  const restrictedCategories = Object.entries(permissions)
    .filter(([_, enabled]) => !enabled)
    .map(([category]) => {
      const categoryNames: Record<string, string> = {
        assets: "Assets",
        liabilities: "Liabilities",
        transactions: "Transactions",
        epf: "EPF/Retirement",
        creditScore: "Credit Score",
        investments: "Investments",
      }
      return categoryNames[category] || category
    })

  // Initialize with personalized welcome message
  useEffect(() => {
    if (messages.length === 0) {
      let welcomeMessage = "Hi! I'm FinAI. I can help you understand your money — but only with your permission. What would you like to know?"
      
      if (financialData && financialProfile) {
        const netWorth = financialData.assets - financialData.liabilities
        const profileType = financialProfile.profileType
        
        welcomeMessage = `Hi! I'm FinAI. I can see you have a ${profileType} investment profile with a net worth of ${new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          minimumFractionDigits: 0,
        }).format(netWorth)}. I'm here to help with personalized financial insights. What would you like to know?`
      }
      
      setMessages([
        {
          id: "welcome",
          content: welcomeMessage,
          role: "assistant",
          timestamp: new Date(),
        },
      ])
    }
  }, [messages.length, financialData, financialProfile])

  // Auto-scroll to bottom when new messages are added
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages])

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    const messageContent = input.trim()
    setInput("")
    setIsLoading(true)

    try {
      // Use the enhanced AI chat API with financial context
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          message: messageContent, 
          permissions 
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const data = await response.json();

      const aiResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: data.response,
        role: "assistant",
        timestamp: new Date(data.timestamp),
      }
      setMessages((prev) => [...prev, aiResponse])
    } catch (error) {
      console.error("Failed to send message:", error)

      // Fallback to error message
      const errorResponse: Message = {
        id: (Date.now() + 1).toString(),
        content: "I'm sorry, I'm having trouble connecting right now. Please try again in a moment.",
        role: "assistant",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorResponse])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleSuggestedPrompt = (prompt: string) => {
    setInput(prompt)
    textareaRef.current?.focus()
  }

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-balance flex items-center gap-2">
            <SparklesIcon className="h-8 w-8 text-blue-500" />
            AI Assistant
          </h1>
          <p className="text-muted-foreground">Ask me anything about your finances</p>
        </div>
      </div>

      {/* Permission Warning Banner */}
      {restrictedCategories.length > 0 && (
        <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20 mb-4">
          <CardContent className="pt-4">
            <div className="flex items-start gap-3">
              <ExclamationTriangleIcon className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                  Some data categories are restricted
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                  FinAI can't see your {restrictedCategories.join(", ")}.
                  <Link href="/permissions" className="underline ml-1 hover:no-underline">
                    Manage Permissions
                  </Link>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Chat Messages */}
      <div className="flex-1 mb-4">
        <ScrollArea className="h-full" ref={scrollAreaRef}>
          <div className="space-y-4 pr-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-3 ${
                    message.role === "user" ? "bg-blue-600 text-white" : "bg-muted text-foreground border"
                  }`}
                >
                  {message.role === "assistant" && (
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="secondary" className="text-xs">
                        FinAI
                      </Badge>
                    </div>
                  )}
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                  <p className={`text-xs mt-2 ${message.role === "user" ? "text-blue-100" : "text-muted-foreground"}`}>
                    {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-muted text-foreground border rounded-lg px-4 py-3 max-w-[80%]">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="secondary" className="text-xs">
                      FinAI
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                      <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                    </div>
                    <span className="text-xs text-muted-foreground">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Suggested Prompts */}
      {messages.length <= 1 && (
        <div className="mb-4">
          <p className="text-sm text-muted-foreground mb-3">Try asking:</p>
          <div className="flex flex-wrap gap-2">
            {getSuggestedPrompts(financialData, financialProfile).map((prompt, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                className="text-xs bg-transparent"
                onClick={() => handleSuggestedPrompt(prompt)}
              >
                {prompt}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="border rounded-lg p-4 bg-card">
        <div className="flex gap-3">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your money..."
            className="min-h-[60px] resize-none border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
            disabled={isLoading}
          />
          <Button onClick={handleSendMessage} disabled={!input.trim() || isLoading} size="sm" className="self-end">
            <PaperAirplaneIcon className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
          <span>Press Enter to send, Shift+Enter for new line</span>
          <span>{input.length}/500</span>
        </div>
      </div>
    </div>
  )
}
