"use client"

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFinancialData, useFinancialTemplates } from "@/hooks/use-financial-data";
import { ArrowPathIcon, SparklesIcon, ChartBarIcon, ShieldCheckIcon } from "@heroicons/react/24/outline";
import type { UserFinancialProfile } from "@/lib/migration";

export default function FinancialDataPage() {
  const { 
    data: financialData, 
    profile: financialProfile, 
    loading, 
    error, 
    refreshData, 
    generateData, 
    updateProfile, 
    applyTemplate,
    clearError 
  } = useFinancialData();
  
  const { templates, loading: templatesLoading } = useFinancialTemplates();
  
  const [editingProfile, setEditingProfile] = useState<UserFinancialProfile | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const handleProfileUpdate = async () => {
    if (!editingProfile) return;
    
    try {
      await updateProfile(editingProfile);
      setEditingProfile(null);
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  const handleTemplateApply = async () => {
    if (!selectedTemplate) return;
    
    try {
      await applyTemplate(selectedTemplate);
      setSelectedTemplate('');
    } catch (error) {
      console.error('Failed to apply template:', error);
    }
  };

  const startEditingProfile = () => {
    setEditingProfile(financialProfile || {
      profileType: 'balanced',
      riskTolerance: 5,
      investmentExperience: 'intermediate',
      financialGoals: []
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Financial Data Management</h1>
        <p className="text-muted-foreground">
          Manage your financial profile and generate personalized financial data
        </p>
      </div>

      {/* Error Banner */}
      {error && (
        <Card className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-800 dark:text-red-200">Error</p>
                <p className="text-xs text-red-700 dark:text-red-300 mt-1">{error}</p>
              </div>
              <Button variant="outline" size="sm" onClick={clearError}>
                Dismiss
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current Financial Data */}
      {financialData && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Current Financial Data</CardTitle>
                <CardDescription>
                  Last updated: {new Date(financialData.lastUpdated).toLocaleString()}
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                onClick={refreshData} 
                disabled={loading}
                className="flex items-center gap-2"
              >
                <ArrowPathIcon className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Refreshing...' : 'Refresh Data'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(financialData.assets - financialData.liabilities)}
                </div>
                <p className="text-sm text-muted-foreground">Net Worth</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">
                  {formatCurrency(financialData.monthlySpending)}
                </div>
                <p className="text-sm text-muted-foreground">Monthly Spending</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">
                  {financialData.creditScore}
                </div>
                <p className="text-sm text-muted-foreground">Credit Score</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Financial Profile */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ChartBarIcon className="h-5 w-5" />
                Financial Profile
              </CardTitle>
              <CardDescription>
                Your investment preferences and financial goals
              </CardDescription>
            </div>
            {financialProfile && !editingProfile && (
              <Button variant="outline" onClick={startEditingProfile}>
                Edit Profile
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {editingProfile ? (
            <div className="space-y-6">
              <div>
                <Label htmlFor="profileType">Investment Style</Label>
                <Select 
                  value={editingProfile.profileType} 
                  onValueChange={(value: any) => 
                    setEditingProfile({...editingProfile, profileType: value})
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conservative">Conservative</SelectItem>
                    <SelectItem value="balanced">Balanced</SelectItem>
                    <SelectItem value="aggressive">Aggressive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="riskTolerance">
                  Risk Tolerance: {editingProfile.riskTolerance}/10
                </Label>
                <Slider
                  value={[editingProfile.riskTolerance]}
                  onValueChange={(value) => 
                    setEditingProfile({...editingProfile, riskTolerance: value[0]})
                  }
                  max={10}
                  min={1}
                  step={1}
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="experience">Investment Experience</Label>
                <Select 
                  value={editingProfile.investmentExperience} 
                  onValueChange={(value: any) => 
                    setEditingProfile({...editingProfile, investmentExperience: value})
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="goals">Financial Goals (one per line)</Label>
                <Textarea
                  value={editingProfile.financialGoals.join('\n')}
                  onChange={(e) => 
                    setEditingProfile({
                      ...editingProfile, 
                      financialGoals: e.target.value.split('\n').filter(g => g.trim())
                    })
                  }
                  placeholder="Emergency Fund&#10;Retirement Planning&#10;Investment Growth"
                  className="mt-2"
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={handleProfileUpdate} disabled={loading}>
                  {loading ? 'Updating...' : 'Update Profile'}
                </Button>
                <Button variant="outline" onClick={() => setEditingProfile(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : financialProfile ? (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Investment Style</p>
                  <Badge variant="secondary" className="capitalize">
                    {financialProfile.profileType}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Risk Tolerance</p>
                  <p className="font-medium">{financialProfile.riskTolerance}/10</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Experience Level</p>
                  <Badge variant="outline" className="capitalize">
                    {financialProfile.investmentExperience}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Financial Goals</p>
                  <p className="font-medium">{financialProfile.financialGoals.length} goals</p>
                </div>
              </div>
              {financialProfile.financialGoals.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Goals:</p>
                  <div className="flex flex-wrap gap-2">
                    {financialProfile.financialGoals.map((goal, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {goal}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No financial profile found</p>
              <Button onClick={startEditingProfile}>Create Profile</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Templates */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SparklesIcon className="h-5 w-5" />
            Financial Templates
          </CardTitle>
          <CardDescription>
            Apply pre-configured financial profiles and generate matching data
          </CardDescription>
        </CardHeader>
        <CardContent>
          {templatesLoading ? (
            <div className="text-center py-4">Loading templates...</div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="template">Choose a Template</Label>
                <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a financial template" />
                  </SelectTrigger>
                  <SelectContent>
                    {templates.map((template) => (
                      <SelectItem key={template.key} value={template.key}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedTemplate && (
                <div className="p-4 border rounded-lg bg-muted/50">
                  {(() => {
                    const template = templates.find(t => t.key === selectedTemplate);
                    return template ? (
                      <div>
                        <h4 className="font-medium mb-2">{template.name}</h4>
                        <p className="text-sm text-muted-foreground mb-3">{template.description}</p>
                        <div className="space-y-2">
                          {template.characteristics.map((char, index) => (
                            <div key={index} className="flex items-center gap-2 text-sm">
                              <ShieldCheckIcon className="h-4 w-4 text-green-500" />
                              {char}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null;
                  })()}
                </div>
              )}

              <Button 
                onClick={handleTemplateApply} 
                disabled={!selectedTemplate || loading}
                className="w-full"
              >
                {loading ? 'Applying Template...' : 'Apply Template'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Generate or refresh your financial data</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <Button 
              variant="outline" 
              onClick={() => generateData()} 
              disabled={loading}
              className="h-auto p-4 flex flex-col items-center gap-2"
            >
              <SparklesIcon className="h-6 w-6" />
              <div className="text-center">
                <div className="font-medium">Generate New Data</div>
                <div className="text-xs text-muted-foreground">
                  Create fresh financial data based on your profile
                </div>
              </div>
            </Button>
            
            <Button 
              variant="outline" 
              onClick={refreshData} 
              disabled={loading}
              className="h-auto p-4 flex flex-col items-center gap-2"
            >
              <ArrowPathIcon className="h-6 w-6" />
              <div className="text-center">
                <div className="font-medium">Refresh Current Data</div>
                <div className="text-xs text-muted-foreground">
                  Update your existing financial data
                </div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}