import { NextResponse } from "next/server"
import { requireAuth, withRateLimit, errorResponse } from "@/lib/middleware"
import { getQueryCache, setQueryCache } from "@/lib/db"
import { searchDocuments, generateAnswer } from "@/lib/search"
import crypto from "crypto"

export const POST = requireAuth(
  withRateLimit(async (req, user) => {
    try {
      const { query, k = 5 } = await req.json()

      if (!query || typeof query !== "string") {
        return errorResponse("Query is required", "INVALID_INPUT")
      }

      if (k < 1 || k > 20) {
        return errorResponse("k must be between 1 and 20", "INVALID_INPUT")
      }

      // Check cache
      const queryHash = crypto
        .createHash("sha256")
        .update(query + user.userId)
        .digest("hex")
      const cached = getQueryCache(queryHash)

      if (cached) {
        return NextResponse.json(JSON.parse(cached.response))
      }

      // Perform search
      const results = searchDocuments(query, k, user.userId)

      // Generate answer
      const answer = generateAnswer(query, results)

      // Format response
      const response = {
        query,
        answer,
        sources: results.map((r) => ({
          documentId: r.documentId,
          documentName: r.documentName,
          pageNumber: r.pageNumber,
          snippet: r.snippet,
          relevanceScore: Math.round(r.score * 100) / 100,
        })),
        timestamp: new Date().toISOString(),
      }

      // Cache response
      setQueryCache(queryHash, query, JSON.stringify(response))

      return NextResponse.json(response)
    } catch (error) {
      console.error("[v0] Ask error:", error)
      return errorResponse("Failed to process query", "QUERY_FAILED", 500)
    }
  }, 60),
)
