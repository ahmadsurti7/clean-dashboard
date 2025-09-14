"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { usePermissions } from "@/hooks/use-permissions"
import { ShieldCheckIcon, BellIcon, UserCircleIcon, Cog6ToothIcon } from "@heroicons/react/24/outline"
import Link from "next/link"

export function SettingsPage() {
  const { permissions } = usePermissions()
  const enabledCount = Object.values(permissions).filter(Boolean).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-balance">Settings</h1>
        <p className="text-muted-foreground">Manage your account and application preferences</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Privacy & Permissions */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <ShieldCheckIcon className="h-5 w-5 text-primary" />
              <div>
                <CardTitle>Privacy & Permissions</CardTitle>
                <CardDescription>Control what data FinAI can access</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Data Categories Enabled</p>
                <p className="text-xs text-muted-foreground">{enabledCount} of 6 categories granted</p>
              </div>
              <Badge variant={enabledCount > 3 ? "default" : "secondary"}>
                {enabledCount > 3 ? "Good" : "Limited"}
              </Badge>
            </div>
            <Link href="/permissions">
              <Button variant="outline" className="w-full bg-transparent">
                Manage Data Permissions
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Account Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <UserCircleIcon className="h-5 w-5 text-primary" />
              <div>
                <CardTitle>Account Settings</CardTitle>
                <CardDescription>Manage your profile and preferences</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Email Notifications</p>
                  <p className="text-xs text-muted-foreground">Receive updates about your finances</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Weekly Reports</p>
                  <p className="text-xs text-muted-foreground">Automated financial summaries</p>
                </div>
                <Switch />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* AI Assistant Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Cog6ToothIcon className="h-5 w-5 text-primary" />
              <div>
                <CardTitle>AI Assistant</CardTitle>
                <CardDescription>Configure FinAI behavior and responses</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Detailed Responses</p>
                  <p className="text-xs text-muted-foreground">Get comprehensive financial explanations</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Proactive Suggestions</p>
                  <p className="text-xs text-muted-foreground">Receive unsolicited financial tips</p>
                </div>
                <Switch />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Security */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <BellIcon className="h-5 w-5 text-primary" />
              <div>
                <CardTitle>Security</CardTitle>
                <CardDescription>Protect your financial data</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <Button variant="outline" className="w-full justify-start bg-transparent">
                Change Password
              </Button>
              <Button variant="outline" className="w-full justify-start bg-transparent">
                Two-Factor Authentication
              </Button>
              <Button variant="outline" className="w-full justify-start bg-transparent">
                Download Data Export
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Danger Zone */}
      <Card className="border-destructive/50">
        <CardHeader>
          <CardTitle className="text-destructive">Danger Zone</CardTitle>
          <CardDescription>Irreversible actions that affect your account</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Delete All Data</p>
              <p className="text-xs text-muted-foreground">Permanently remove all your financial data from FinAI</p>
            </div>
            <Button variant="destructive" size="sm">
              Delete Data
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
