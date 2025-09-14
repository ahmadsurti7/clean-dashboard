"use client"

import { useState, useEffect } from "react"
import { usePermissions } from "./use-permissions"
import { useFinancialData } from "./use-financial-data"

interface MockFinancialData {
  assets: number
  liabilities: number
  monthlySpending: number
  epfBalance: number
  creditScore: number
  investments: number
}

export function useMockData() {
  const [data, setData] = useState<MockFinancialData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { permissions } = usePermissions()
  const { data: financialData, loading: financialLoading, error } = useFinancialData()

  useEffect(() => {
    const processData = () => {
      setIsLoading(financialLoading)
      
      if (financialData) {
        // Use real user financial data
        setData({
          assets: financialData.assets,
          liabilities: financialData.liabilities,
          monthlySpending: financialData.monthlySpending,
          epfBalance: financialData.epfBalance,
          creditScore: financialData.creditScore,
          investments: financialData.investments,
        })
      } else if (!financialLoading && error) {
        console.error("Failed to fetch financial data:", error)
        // Fallback to mock data only if there's an error and not loading
        setData({
          assets: 825000,
          liabilities: 310000,
          monthlySpending: 42000,
          epfBalance: 1250000,
          creditScore: 750,
          investments: 450000,
        })
      }
    }

    processData()
  }, [financialData, financialLoading, error])

  return { data, isLoading }
}
