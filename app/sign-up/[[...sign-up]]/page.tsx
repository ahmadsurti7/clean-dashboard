import { SignUp } from '@clerk/nextjs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Link from 'next/link'

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Branding Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-xl font-bold">F</span>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-foreground">Join FinAI</h1>
          <p className="text-muted-foreground">
            Create your account and start managing your finances with AI
          </p>
        </div>

        {/* Authentication Card */}
        <Card className="border-border">
          <CardHeader className="space-y-1 text-center pb-4">
            <CardTitle className="text-xl">Create Account</CardTitle>
            <CardDescription>
              Get started with your personalized financial dashboard
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-6">
            <SignUp 
              appearance={{
                elements: {
                  formButtonPrimary: 
                    "bg-primary text-primary-foreground hover:bg-primary/90 text-sm normal-case",
                  card: "bg-transparent shadow-none border-0 p-0",
                  headerTitle: "hidden",
                  headerSubtitle: "hidden",
                  socialButtonsBlockButton: 
                    "bg-secondary text-secondary-foreground border border-border hover:bg-secondary/80 text-sm normal-case",
                  socialButtonsBlockButtonText: "font-medium",
                  formFieldInput: 
                    "bg-background border border-border text-foreground placeholder:text-muted-foreground focus:border-ring",
                  formFieldLabel: "text-foreground text-sm font-medium",
                  footerActionLink: "text-primary hover:text-primary/80",
                  identityPreviewText: "text-foreground",
                  identityPreviewEditButton: "text-primary hover:text-primary/80",
                  formResendCodeLink: "text-primary hover:text-primary/80",
                  otpCodeFieldInput: 
                    "bg-background border border-border text-foreground focus:border-ring",
                  formFieldSuccessText: "text-green-600 dark:text-green-400",
                  formFieldErrorText: "text-destructive",
                  alert: "bg-destructive/10 text-destructive border border-destructive/20",
                  alertText: "text-destructive text-sm",
                }
              }}
              redirectUrl="/"
              signInUrl="/sign-in"
            />
          </CardContent>
        </Card>

        {/* Footer Links */}
        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link 
              href="/sign-in" 
              className="text-primary hover:text-primary/80 font-medium underline underline-offset-4"
            >
              Sign in here
            </Link>
          </p>
          <div className="text-xs text-muted-foreground space-y-1">
            <p>By creating an account, you agree to our privacy-first approach</p>
            <p>Your financial data stays secure and under your control</p>
          </div>
        </div>
      </div>
    </div>
  )
}