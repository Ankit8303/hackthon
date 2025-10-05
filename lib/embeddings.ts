// Simple embedding function using TF-IDF-like approach
// In production, you'd use OpenAI embeddings or similar
export function generateEmbedding(text: string): number[] {
  const words = text.toLowerCase().match(/\b\w+\b/g) || []
  const embedding = new Array(384).fill(0) // 384-dimensional vector

  // Simple hash-based embedding
  words.forEach((word, idx) => {
    const hash = hashString(word)
    for (let i = 0; i < 384; i++) {
      embedding[i] += Math.sin(hash * (i + 1)) * (1 / (idx + 1))
    }
  })

  // Normalize
  const magnitude = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0))
  return embedding.map((val) => val / (magnitude || 1))
}

export function cosineSimilarity(a: number[], b: number[]): number {
  let dotProduct = 0
  let magnitudeA = 0
  let magnitudeB = 0

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i]
    magnitudeA += a[i] * a[i]
    magnitudeB += b[i] * b[i]
  }

  return dotProduct / (Math.sqrt(magnitudeA) * Math.sqrt(magnitudeB))
}

function hashString(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    hash = (hash << 5) - hash + char
    hash = hash & hash
  }
  return Math.abs(hash)
}

export function extractPages(content: string): string[] {
  // Simple page extraction - split by page markers or chunks
  const pageSize = 1000 // characters per page
  const pages: string[] = []

  for (let i = 0; i < content.length; i += pageSize) {
    pages.push(content.slice(i, i + pageSize))
  }

  return pages.length > 0 ? pages : [content]
}
