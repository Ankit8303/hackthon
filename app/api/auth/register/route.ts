import { type NextRequest, NextResponse } from "next/server"
import { createUser, getUser } from "@/lib/db"
import { hashPassword, generateToken } from "@/lib/auth"
import { errorResponse } from "@/lib/middleware"

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()

    if (!email || !password) {
      return errorResponse("Email and password are required", "INVALID_INPUT")
    }

    if (password.length < 6) {
      return errorResponse("Password must be at least 6 characters", "INVALID_INPUT")
    }

    // Check if user exists
    const existingUser = getUser(email)
    if (existingUser) {
      return errorResponse("User already exists", "USER_EXISTS", 409)
    }

    // Create user
    const passwordHash = await hashPassword(password)
    const userId = createUser(email, passwordHash) as number

    // Generate token
    const token = generateToken({
      userId,
      email,
      isAdmin: false,
    })

    return NextResponse.json({
      token,
      user: {
        id: userId,
        email,
        isAdmin: false,
      },
    })
  } catch (error) {
    console.error("[v0] Registration error:", error)
    return errorResponse("Internal server error", "INTERNAL_ERROR", 500)
  }
}
