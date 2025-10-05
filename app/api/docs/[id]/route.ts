import { type NextRequest, NextResponse } from "next/server"
import { authenticateRequest, errorResponse } from "@/lib/middleware"
import { getDocument } from "@/lib/db"

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const documentId = Number.parseInt(params.id)
    if (isNaN(documentId)) {
      return errorResponse("Invalid document ID", "INVALID_INPUT")
    }

    const document = getDocument(documentId)
    if (!document) {
      return errorResponse("Document not found", "NOT_FOUND", 404)
    }

    // Check access permissions
    const user = authenticateRequest(req)
    const shareToken = req.nextUrl.searchParams.get("token")

    // Allow access if:
    // 1. User owns the document
    // 2. Document is not private
    // 3. Valid share token provided
    const hasAccess =
      (user && user.userId === document.user_id) ||
      document.is_private === 0 ||
      (shareToken && document.share_token === shareToken)

    if (!hasAccess) {
      return errorResponse("Access denied", "FORBIDDEN", 403)
    }

    return NextResponse.json({
      id: document.id,
      filename: document.filename,
      content: document.content,
      pageCount: document.page_count,
      sizeBytes: document.size_bytes,
      isPrivate: document.is_private === 1,
      shareToken: document.share_token,
      createdAt: document.created_at,
    })
  } catch (error) {
    console.error("[v0] Document fetch error:", error)
    return errorResponse("Failed to fetch document", "FETCH_FAILED", 500)
  }
}
