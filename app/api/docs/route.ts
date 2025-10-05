import { NextResponse } from "next/server"
import { requireAuth, withRateLimit, errorResponse } from "@/lib/middleware"
import { createDocument, getDocuments, getDocumentCount, checkIdempotencyKey, setIdempotencyKey } from "@/lib/db"
import { generateShareToken } from "@/lib/auth"
import { extractPages, generateEmbedding } from "@/lib/embeddings"
import { createEmbedding } from "@/lib/db"

// POST /api/docs - Upload document
export const POST = requireAuth(
  withRateLimit(async (req, user) => {
    try {
      // Check idempotency key
      const idempotencyKey = req.headers.get("idempotency-key")
      if (idempotencyKey) {
        const cached = checkIdempotencyKey(idempotencyKey, user.userId)
        if (cached) {
          return NextResponse.json(JSON.parse(cached.response))
        }
      }

      const formData = await req.formData()
      const file = formData.get("file") as File
      const isPrivate = formData.get("private") === "true"

      if (!file) {
        return errorResponse("File is required", "INVALID_INPUT")
      }

      // Read file content
      const content = await file.text()
      const sizeBytes = file.size

      // Extract pages
      const pages = extractPages(content)
      const pageCount = pages.length

      // Generate share token if not private
      const shareToken = isPrivate ? null : generateShareToken()

      // Create document
      const documentId = createDocument(
        user.userId,
        file.name,
        content,
        pageCount,
        sizeBytes,
        isPrivate,
        shareToken,
      ) as number

      // Generate embeddings for each page
      for (let i = 0; i < pages.length; i++) {
        const embedding = generateEmbedding(pages[i])
        createEmbedding(documentId, i + 1, pages[i], embedding)
      }

      const response = {
        id: documentId,
        filename: file.name,
        pageCount,
        sizeBytes,
        isPrivate,
        shareToken,
        createdAt: new Date().toISOString(),
      }

      // Cache response if idempotency key provided
      if (idempotencyKey) {
        setIdempotencyKey(idempotencyKey, user.userId, JSON.stringify(response))
      }

      return NextResponse.json(response, { status: 201 })
    } catch (error) {
      console.error("[v0] Document upload error:", error)
      return errorResponse("Failed to upload document", "UPLOAD_FAILED", 500)
    }
  }, 60),
)

// GET /api/docs - List documents
export const GET = requireAuth(async (req, user) => {
  try {
    const { searchParams } = new URL(req.url)
    const limit = Math.min(Number.parseInt(searchParams.get("limit") || "10"), 100)
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    const documents = getDocuments(user.userId, limit, offset)
    const total = getDocumentCount(user.userId)

    return NextResponse.json({
      documents: documents.map((doc) => ({
        id: doc.id,
        filename: doc.filename,
        pageCount: doc.page_count,
        sizeBytes: doc.size_bytes,
        isPrivate: doc.is_private === 1,
        createdAt: doc.created_at,
      })),
      pagination: {
        limit,
        offset,
        total,
        hasMore: offset + limit < total,
      },
    })
  } catch (error) {
    console.error("[v0] Document list error:", error)
    return errorResponse("Failed to fetch documents", "FETCH_FAILED", 500)
  }
})
