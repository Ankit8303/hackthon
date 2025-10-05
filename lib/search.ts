import { getEmbeddings, getDocument } from "./db"
import { generateEmbedding, cosineSimilarity } from "./embeddings"

export interface SearchResult {
  documentId: number
  documentName: string
  pageNumber: number
  snippet: string
  score: number
}

export function searchDocuments(query: string, k = 5, userId?: number): SearchResult[] {
  // Generate query embedding
  const queryEmbedding = generateEmbedding(query)

  // Get all embeddings
  const allEmbeddings = getEmbeddings()

  // Calculate similarities
  const results: Array<{
    documentId: number
    pageNumber: number
    content: string
    score: number
  }> = []

  for (const emb of allEmbeddings) {
    const embedding = JSON.parse(emb.embedding)
    const score = cosineSimilarity(queryEmbedding, embedding)

    // Filter by user if specified
    if (userId) {
      const doc = getDocument(emb.document_id)
      if (!doc || doc.user_id !== userId) {
        continue
      }
    }

    results.push({
      documentId: emb.document_id,
      pageNumber: emb.page_number,
      content: emb.content,
      score,
    })
  }

  // Sort by score and take top k
  results.sort((a, b) => b.score - a.score)
  const topResults = results.slice(0, k)

  // Format results with document names and snippets
  return topResults.map((result) => {
    const doc = getDocument(result.documentId)
    const snippet = extractSnippet(result.content, query)

    return {
      documentId: result.documentId,
      documentName: doc?.filename || "Unknown",
      pageNumber: result.pageNumber,
      snippet,
      score: result.score,
    }
  })
}

function extractSnippet(content: string, query: string, maxLength = 200): string {
  const queryWords = query.toLowerCase().split(/\s+/)
  const contentLower = content.toLowerCase()

  // Find the best position to extract snippet
  let bestPosition = 0
  let bestScore = 0

  for (let i = 0; i < content.length - maxLength; i += 50) {
    const window = contentLower.slice(i, i + maxLength)
    let score = 0

    for (const word of queryWords) {
      if (window.includes(word)) {
        score++
      }
    }

    if (score > bestScore) {
      bestScore = score
      bestPosition = i
    }
  }

  // Extract snippet
  let snippet = content.slice(bestPosition, bestPosition + maxLength)

  // Clean up snippet
  if (bestPosition > 0) {
    snippet = "..." + snippet
  }
  if (bestPosition + maxLength < content.length) {
    snippet = snippet + "..."
  }

  return snippet.trim()
}

export function generateAnswer(query: string, results: SearchResult[]): string {
  if (results.length === 0) {
    return "I couldn't find any relevant information to answer your question."
  }

  // Simple answer generation based on top results
  const topResult = results[0]

  return `Based on the documents, ${topResult.snippet} (from ${topResult.documentName}, page ${topResult.pageNumber})`
}
