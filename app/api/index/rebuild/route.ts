import { NextResponse } from "next/server"
import { requireAdmin, errorResponse } from "@/lib/middleware"
import { getAllDocuments, clearEmbeddings, createEmbedding } from "@/lib/db"
import { extractPages, generateEmbedding } from "@/lib/embeddings"

export const POST = requireAdmin(async (req, user) => {
  try {
    // Clear existing embeddings
    clearEmbeddings()

    // Get all documents
    const documents = getAllDocuments()

    let totalEmbeddings = 0

    // Rebuild embeddings for each document
    for (const doc of documents) {
      const pages = extractPages(doc.content)

      for (let i = 0; i < pages.length; i++) {
        const embedding = generateEmbedding(pages[i])
        createEmbedding(doc.id, i + 1, pages[i], embedding)
        totalEmbeddings++
      }
    }

    return NextResponse.json({
      message: "Index rebuilt successfully",
      documentsProcessed: documents.length,
      embeddingsCreated: totalEmbeddings,
    })
  } catch (error) {
    console.error("[v0] Index rebuild error:", error)
    return errorResponse("Failed to rebuild index", "REBUILD_FAILED", 500)
  }
})
