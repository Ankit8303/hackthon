import { NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware"
import { getIndexStats } from "@/lib/db"

export const GET = requireAuth(async (req, user) => {
  try {
    const stats = getIndexStats()

    return NextResponse.json({
      ...stats,
      lastUpdated: new Date().toISOString(),
    })
  } catch (error) {
    console.error("[v0] Index stats error:", error)
    return NextResponse.json({ error: { message: "Failed to fetch stats", code: "STATS_FAILED" } }, { status: 500 })
  }
})
