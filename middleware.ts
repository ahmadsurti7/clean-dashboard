import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

// Define public routes that don't require authentication
const isPublicRoute = createRouteMatcher([
    '/sign-in(.*)',
    '/sign-up(.*)',
    '/api/auth/health',
    '/api/monitoring/errors',
])

// Define API routes that need special error handling
const isApiRoute = createRouteMatcher([
    '/api/(.*)',
])

export default clerkMiddleware(async (auth, req) => {
    try {
        // Skip protection for public routes
        if (isPublicRoute(req)) {
            return NextResponse.next()
        }

        // For API routes, handle authentication errors gracefully
        if (isApiRoute(req)) {
            try {
                await auth.protect()
                return NextResponse.next()
            } catch (error) {
                console.error('API authentication error:', error)
                
                // Return JSON error response for API routes
                return NextResponse.json(
                    { 
                        error: 'Authentication required',
                        message: 'Please sign in to access this resource',
                        code: 'AUTH_REQUIRED'
                    },
                    { status: 401 }
                )
            }
        }

        // For regular routes, protect with Clerk's default behavior
        await auth.protect()
        return NextResponse.next()

    } catch (error) {
        console.error('Middleware error:', error)
        
        // Check if it's a Clerk service error
        if (error instanceof Error) {
            const errorMessage = error.message.toLowerCase()
            
            // Handle Clerk service unavailable
            if (errorMessage.includes('service unavailable') || 
                errorMessage.includes('network') ||
                errorMessage.includes('timeout')) {
                
                // Redirect to a fallback page for service issues
                const fallbackUrl = new URL('/auth-fallback', req.url)
                fallbackUrl.searchParams.set('error', 'service_unavailable')
                fallbackUrl.searchParams.set('returnUrl', req.url)
                
                return NextResponse.redirect(fallbackUrl)
            }
            
            // Handle other authentication errors
            if (errorMessage.includes('unauthorized') || 
                errorMessage.includes('invalid token')) {
                
                const signInUrl = new URL('/sign-in', req.url)
                signInUrl.searchParams.set('returnUrl', req.url)
                
                return NextResponse.redirect(signInUrl)
            }
        }
        
        // For unexpected errors, redirect to sign-in as fallback
        const signInUrl = new URL('/sign-in', req.url)
        signInUrl.searchParams.set('error', 'unexpected')
        signInUrl.searchParams.set('returnUrl', req.url)
        
        return NextResponse.redirect(signInUrl)
    }
})

export const config = {
    matcher: [
        // Skip Next.js internals and all static files, unless found in search params
        '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
        // Always run for API routes
        '/(api|trpc)(.*)',
    ],
}