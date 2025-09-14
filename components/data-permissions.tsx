"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useToast } from "@/hooks/use-toast" // Import useToast hook
import {
  InformationCircleIcon,
  BanknotesIcon,
  CreditCardIcon,
  ArrowsRightLeftIcon,
  BuildingLibraryIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
} from "@heroicons/react/24/outline"
import { usePermissions } from "@/hooks/use-permissions"
import { SyncStatus } from "@/components/sync-status"

const permissionCategories = [
  {
    id: "assets",
    name: "Assets",
    description: "Bank balances, cash, property",
    icon: BanknotesIcon,
    details: "Includes checking accounts, savings accounts, cash on hand, real estate, and other valuable assets.",
  },
  {
    id: "liabilities",
    name: "Liabilities",
    description: "Loans, credit card debt",
    icon: CreditCardIcon,
    details: "Includes credit card balances, personal loans, mortgages, and other debts.",
  },
  {
    id: "transactions",
    name: "Transactions",
    description: "Income, expenses, transfers",
    icon: ArrowsRightLeftIcon,
    details: "Includes salary, spending history, bill payments, and money transfers.",
  },
  {
    id: "epf",
    name: "EPF/Retirement",
    description: "Contributions, current balance",
    icon: BuildingLibraryIcon,
    details: "Includes EPF contributions, retirement account balances, and pension information.",
  },
  {
    id: "creditScore",
    name: "Credit Score",
    description: "Your credit rating",
    icon: ChartBarIcon,
    details: "Includes credit score, credit history, and credit utilization information.",
  },
  {
    id: "investments",
    name: "Investments",
    description: "Stocks, mutual funds, bonds",
    icon: ArrowTrendingUpIcon,
    details: "Includes stock portfolios, mutual fund holdings, bonds, and other investment accounts.",
  },
]

export function DataPermissions() {
  const { permissions, updatePermissions, isLoading, syncError, clearSyncError } = usePermissions()
  const { toast } = useToast() // Declare useToast hook
  const [hasChanges, setHasChanges] = useState(false)

  const handlePermissionChange = async (categoryId: string, enabled: boolean) => {
    const newPermissions = { ...permissions, [categoryId]: enabled }

    try {
      await updatePermissions(newPermissions)
      setHasChanges(true)

      const category = permissionCategories.find((c) => c.id === categoryId)
      toast({
        title: enabled ? "Access granted" : "Access revoked",
        description: `FinAI ${enabled ? "can now use" : "will no longer use"} your ${category?.name.toLowerCase()} data.`,
      })
    } catch (error) {
      toast({
        title: "Update failed",
        description: "Failed to update permissions. Changes saved locally.",
        variant: "destructive",
      })
    }
  }

  const handleSave = async () => {
    // This will be implemented when we add backend integration
    setHasChanges(false)
    toast({
      title: "Permissions saved",
      description: "Your data access preferences have been updated.",
    })
  }

  const enabledCount = Object.values(permissions).filter(Boolean).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-balance">Data Access Control</h1>
        <p className="text-muted-foreground">Choose what FinAI can see. You control your privacy.</p>
      </div>

      <SyncStatus
        error={syncError}
        isLoading={isLoading}
        onRetry={() => window.location.reload()}
        onDismiss={clearSyncError}
      />

      <div className="flex items-center gap-4">
        <Badge variant="outline" className="text-sm">
          {enabledCount} of {permissionCategories.length} categories enabled
        </Badge>
        {hasChanges && (
          <Button onClick={handleSave} disabled={isLoading}>
            Save Changes
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <TooltipProvider>
          {permissionCategories.map((category) => {
            const IconComponent = category.icon
            const isEnabled = permissions[category.id as keyof Permissions] || false

            return (
              <Card
                key={category.id}
                className={`transition-colors ${isEnabled ? "border-primary/50" : "border-border"}`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`p-2 rounded-lg ${isEnabled ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                          }`}
                      >
                        <IconComponent className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base text-gray-900 dark:text-gray-100">{category.name}</CardTitle>
                        <CardDescription className="text-sm text-gray-600 dark:text-gray-400">
                          {category.description}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                            <InformationCircleIcon className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p>{category.details}</p>
                        </TooltipContent>
                      </Tooltip>
                      <Switch
                        checked={isEnabled}
                        onCheckedChange={(checked) => handlePermissionChange(category.id, checked)}
                        disabled={isLoading}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    Status:{" "}
                    {isEnabled ? (
                      <span className="text-green-900 dark:text-green-200 font-medium">AI can access this data</span>
                    ) : (
                      <span className="text-red-900 dark:text-red-200 font-medium">AI cannot access this data</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </TooltipProvider>
      </div>

      <Card className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
        <CardHeader>
          <CardTitle className="text-amber-800 dark:text-amber-200">Privacy Notice</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-amber-700 dark:text-amber-300">
          <p>
            Your financial data is processed locally and only the categories you enable are used by FinAI. You can
            change these permissions at any time. Disabling a category immediately prevents FinAI from accessing that
            data in future conversations.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
