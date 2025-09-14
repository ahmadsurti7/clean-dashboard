"use client"

import type React from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { usePermissions } from "@/hooks/use-permissions"
import {
  BanknotesIcon,
  CreditCardIcon,
  ScaleIcon,
  ArrowsRightLeftIcon,
  BuildingLibraryIcon,
  ChartBarIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline"
import Link from "next/link"
import { useMockData } from "@/hooks/use-mock-data"
import { useFinancialData } from "@/hooks/use-financial-data"

interface DashboardCardProps {
  title: string
  value: string | number
  description: string
  icon: React.ComponentType<{ className?: string }>
  isRestricted: boolean
  formatValue?: (value: number) => string
}

function DashboardCard({ title, value, description, icon: Icon, isRestricted, formatValue }: DashboardCardProps) {
  if (isRestricted) {
    return (
      <Card className="border-dashed border-muted-foreground/30 bg-muted/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
          <LockClosedIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-muted-foreground">---</div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <div className="mt-3">
            <Link href="/permissions">
              <Button variant="outline" size="sm" className="text-xs bg-transparent">
                Grant Access
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    )
  }

  const displayValue = typeof value === "number" && formatValue ? formatValue(value) : value

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{displayValue}</div>
        <p className="text-xs text-muted-foreground mt-1">{description}</p>
      </CardContent>
    </Card>
  )
}

export function DashboardHome() {
  const { permissions } = usePermissions()
  const { data, isLoading } = useMockData()
  const { refreshData, generateData, loading: financialLoading, error: financialError } = useFinancialData()

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount)
  }

  const formatCreditScore = (score: number) => {
    let rating = "Poor"
    if (score >= 750) rating = "Excellent"
    else if (score >= 700) rating = "Good"
    else if (score >= 650) rating = "Fair"

    return `${score} • ${rating}`
  }

  // Calculate net worth only if both assets and liabilities are accessible
  const canShowNetWorth = permissions.assets && permissions.liabilities
  const netWorth = canShowNetWorth && data ? data.assets - data.liabilities : 0

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-balance">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to FinAI - Your AI-powered personal finance assistant</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-muted rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-balance">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to FinAI - Your AI-powered personal finance assistant</p>
      </div>

      {/* Permission Status Banner */}
      {Object.values(permissions).some((p) => !p) && (
        <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                  Some data categories are restricted
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                  FinAI can't see all your financial data. Grant access to get better insights.
                </p>
              </div>
              <Link href="/permissions">
                <Button variant="outline" size="sm">
                  Manage Permissions
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <DashboardCard
          title="Total Assets"
          value={data?.assets || 0}
          description="Bank balances, cash, property"
          icon={BanknotesIcon}
          isRestricted={!permissions.assets}
          formatValue={formatCurrency}
        />

        <DashboardCard
          title="Total Liabilities"
          value={data?.liabilities || 0}
          description="Loans, credit card debt"
          icon={CreditCardIcon}
          isRestricted={!permissions.liabilities}
          formatValue={formatCurrency}
        />

        <DashboardCard
          title="Net Worth"
          value={netWorth}
          description="Assets minus liabilities"
          icon={ScaleIcon}
          isRestricted={!canShowNetWorth}
          formatValue={formatCurrency}
        />

        <DashboardCard
          title="Monthly Spending"
          value={data?.monthlySpending || 0}
          description="Current month expenses"
          icon={ArrowsRightLeftIcon}
          isRestricted={!permissions.transactions}
          formatValue={formatCurrency}
        />

        <DashboardCard
          title="EPF Balance"
          value={data?.epfBalance || 0}
          description="Retirement contributions"
          icon={BuildingLibraryIcon}
          isRestricted={!permissions.epf}
          formatValue={formatCurrency}
        />

        <DashboardCard
          title="Credit Score"
          value={data?.creditScore || 0}
          description="Current credit rating"
          icon={ChartBarIcon}
          isRestricted={!permissions.creditScore}
          formatValue={formatCreditScore}
        />
      </div>

      {/* Financial Data Management */}
      {financialError && (
        <Card className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-800 dark:text-red-200">
                  Financial data error
                </p>
                <p className="text-xs text-red-700 dark:text-red-300 mt-1">
                  {financialError}
                </p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => generateData()}
                disabled={financialLoading}
              >
                {financialLoading ? 'Generating...' : 'Generate Data'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Ask FinAI</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Get insights about your finances with natural language questions.
            </p>
            <Link href="/assistant">
              <Button className="w-full">Start Conversation</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Privacy Controls</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Manage what data FinAI can access and use for insights.
            </p>
            <Link href="/permissions">
              <Button variant="outline" className="w-full bg-transparent">
                Manage Permissions
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Financial Data</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Refresh your financial data or generate new sample data.
            </p>
            <div className="space-y-2">
              <Button 
                variant="outline" 
                className="w-full bg-transparent" 
                onClick={() => refreshData()}
                disabled={financialLoading}
              >
                {financialLoading ? 'Refreshing...' : 'Refresh Data'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
