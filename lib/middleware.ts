import { type NextRequest, NextResponse } from "next/server"
import { verifyToken, type JWTPayload } from "./auth"
import { checkRateLimit } from "./db"

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload
}

export function errorResponse(message: string, code: string, status = 400) {
  return NextResponse.json(
    {
      error: {
        message,
        code,
      },
    },
    { status },
  )
}

export function authenticateRequest(req: NextRequest): JWTPayload | null {
  const authHeader = req.headers.get("authorization")
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null
  }

  const token = authHeader.substring(7)
  return verifyToken(token)
}

export function requireAuth(handler: (req: NextRequest, user: JWTPayload) => Promise<NextResponse>) {
  return async (req: NextRequest) => {
    const user = authenticateRequest(req)
    if (!user) {
      return errorResponse("Authentication required", "UNAUTHORIZED", 401)
    }
    return handler(req, user)
  }
}

export function requireAdmin(handler: (req: NextRequest, user: JWTPayload) => Promise<NextResponse>) {
  return async (req: NextRequest) => {
    const user = authenticateRequest(req)
    if (!user) {
      return errorResponse("Authentication required", "UNAUTHORIZED", 401)
    }
    if (!user.isAdmin) {
      return errorResponse("Admin access required", "FORBIDDEN", 403)
    }
    return handler(req, user)
  }
}

export function withRateLimit(handler: (req: NextRequest, user: JWTPayload) => Promise<NextResponse>, limit = 60) {
  return async (req: NextRequest, user: JWTPayload) => {
    const endpoint = req.nextUrl.pathname
    if (!checkRateLimit(user.userId, endpoint, limit)) {
      return errorResponse("Rate limit exceeded", "RATE_LIMIT_EXCEEDED", 429)
    }
    return handler(req, user)
  }
}
