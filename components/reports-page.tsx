"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { usePermissions } from "@/hooks/use-permissions"
import { useMockData } from "@/hooks/use-mock-data"
import { useFinancialData } from "@/hooks/use-financial-data"
import { ChartBarIcon, DocumentArrowDownIcon, CalendarIcon, LockClosedIcon } from "@heroicons/react/24/outline"
import Link from "next/link"

const reportTypes = [
  {
    id: "spending-analysis",
    name: "Spending Analysis",
    description: "Monthly and quarterly spending breakdown",
    requiredPermissions: ["transactions"],
    icon: ChartBarIcon,
  },
  {
    id: "net-worth-trend",
    name: "Net Worth Trend",
    description: "Track your wealth over time",
    requiredPermissions: ["assets", "liabilities"],
    icon: ChartBarIcon,
  },
  {
    id: "investment-performance",
    name: "Investment Performance",
    description: "Portfolio returns and allocation",
    requiredPermissions: ["investments"],
    icon: ChartBarIcon,
  },
  {
    id: "credit-health",
    name: "Credit Health Report",
    description: "Credit score trends and recommendations",
    requiredPermissions: ["creditScore"],
    icon: ChartBarIcon,
  },
  {
    id: "retirement-planning",
    name: "Retirement Planning",
    description: "EPF growth and retirement projections",
    requiredPermissions: ["epf"],
    icon: ChartBarIcon,
  },
]

export function ReportsPage() {
  const { permissions } = usePermissions()
  const { data, isLoading } = useMockData()
  const { data: financialData, profile: financialProfile } = useFinancialData()

  const canGenerateReport = (requiredPermissions: string[]) => {
    return requiredPermissions.every((permission) => permissions[permission as keyof typeof permissions])
  }

  const getRestrictedPermissions = (requiredPermissions: string[]) => {
    return requiredPermissions.filter((permission) => !permissions[permission as keyof typeof permissions])
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-balance">Reports</h1>
          <p className="text-muted-foreground">Generate detailed financial reports and insights</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-1/2"></div>
                <div className="h-3 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-10 bg-muted rounded"></div>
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
        <h1 className="text-3xl font-bold tracking-tight text-balance">Reports</h1>
        <p className="text-muted-foreground">Generate detailed financial reports and insights</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reportTypes.map((report) => {
          const IconComponent = report.icon
          const canGenerate = canGenerateReport(report.requiredPermissions)
          const restrictedPermissions = getRestrictedPermissions(report.requiredPermissions)

          return (
            <Card
              key={report.id}
              className={cn(
                "transition-colors",
                canGenerate ? "border-border" : "border-dashed border-muted-foreground/30 bg-muted/20",
              )}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "p-2 rounded-lg",
                        canGenerate ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {canGenerate ? <IconComponent className="h-5 w-5" /> : <LockClosedIcon className="h-5 w-5" />}
                    </div>
                    <div>
                      <CardTitle className={cn("text-base", !canGenerate && "text-muted-foreground")}>
                        {report.name}
                      </CardTitle>
                      <CardDescription>{report.description}</CardDescription>
                    </div>
                  </div>
                </div>
                {!canGenerate && (
                  <div className="mt-2">
                    <p className="text-xs text-muted-foreground mb-2">
                      Requires access to: {restrictedPermissions.join(", ")}
                    </p>
                    <Link href="/permissions">
                      <Badge variant="outline" className="text-xs cursor-pointer hover:bg-muted">
                        Grant Access
                      </Badge>
                    </Link>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Button
                    variant={canGenerate ? "default" : "outline"}
                    size="sm"
                    disabled={!canGenerate}
                    className="flex items-center gap-2"
                  >
                    <DocumentArrowDownIcon className="h-4 w-4" />
                    {canGenerate ? "Generate Report" : "Access Restricted"}
                  </Button>
                  {canGenerate && (
                    <Button variant="outline" size="sm" className="flex items-center gap-2 bg-transparent">
                      <CalendarIcon className="h-4 w-4" />
                      Schedule
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Financial Profile Summary */}
      {financialProfile && (
        <Card>
          <CardHeader>
            <CardTitle>Your Financial Profile</CardTitle>
            <CardDescription>Personalized insights based on your financial profile</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="text-center">
                <div className="text-lg font-bold capitalize text-blue-600">
                  {financialProfile.profileType}
                </div>
                <p className="text-sm text-muted-foreground">Investment Style</p>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-green-600">
                  {financialProfile.riskTolerance}/10
                </div>
                <p className="text-sm text-muted-foreground">Risk Tolerance</p>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold capitalize text-purple-600">
                  {financialProfile.investmentExperience}
                </div>
                <p className="text-sm text-muted-foreground">Experience Level</p>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-orange-600">
                  {financialProfile.financialGoals.length}
                </div>
                <p className="text-sm text-muted-foreground">Active Goals</p>
              </div>
            </div>
            {financialProfile.financialGoals.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Financial Goals:</p>
                <div className="flex flex-wrap gap-2">
                  {financialProfile.financialGoals.map((goal, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {goal}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Quick Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Report Summary</CardTitle>
          <CardDescription>Overview of available reports based on your permissions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {reportTypes.filter((r) => canGenerateReport(r.requiredPermissions)).length}
              </div>
              <p className="text-sm text-muted-foreground">Available Reports</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-amber-600">
                {reportTypes.filter((r) => !canGenerateReport(r.requiredPermissions)).length}
              </div>
              <p className="text-sm text-muted-foreground">Restricted Reports</p>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {Object.values(permissions).filter(Boolean).length}
              </div>
              <p className="text-sm text-muted-foreground">Active Permissions</p>
            </div>
          </div>
          {financialData && (
            <div className="mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-2">Last Updated: {new Date(financialData.lastUpdated).toLocaleDateString()}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function cn(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(" ")
}
