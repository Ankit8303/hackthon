import { type NextRequest, NextResponse } from "next/server"
import { getUser } from "@/lib/db"
import { verifyPassword, generateToken } from "@/lib/auth"
import { errorResponse } from "@/lib/middleware"

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return errorResponse("Email and password are required", "INVALID_INPUT")
    }

    // Get user
    const user = getUser(email)
    if (!user) {
      return errorResponse("Invalid credentials", "INVALID_CREDENTIALS", 401)
    }

    // Verify password
    const isValid = await verifyPassword(password, user.password_hash)
    if (!isValid) {
      return errorResponse("Invalid credentials", "INVALID_CREDENTIALS", 401)
    }

    // Generate token
    const token = generateToken({
      userId: user.id,
      email: user.email,
      isAdmin: user.is_admin === 1,
    })

    return NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        isAdmin: user.is_admin === 1,
      },
    })
  } catch (error) {
    console.error("[v0] Login error:", error)
    return errorResponse("Internal server error", "INTERNAL_ERROR", 500)
  }
}
