import Database from "better-sqlite3"
import path from "path"
import fs from "fs"

const dbPath = path.join(process.cwd(), "data", "knowledgescout.db")

// Ensure data directory exists
const dataDir = path.dirname(dbPath)
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

// Initialize database
const db = new Database(dbPath)
db.pragma("journal_mode = WAL")

// Run initialization script
const initScript = fs.readFileSync(path.join(process.cwd(), "scripts", "001-init-database.sql"), "utf-8")
db.exec(initScript)

export default db

// Helper functions
export function getUser(email: string) {
  return db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any
}

export function getUserById(id: number) {
  return db.prepare("SELECT * FROM users WHERE id = ?").get(id) as any
}

export function createUser(email: string, passwordHash: string) {
  const result = db.prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)").run(email, passwordHash)
  return result.lastInsertRowid
}

export function getDocuments(userId: number, limit: number, offset: number) {
  return db
    .prepare(
      "SELECT id, filename, page_count, size_bytes, is_private, created_at FROM documents WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
    )
    .all(userId, limit, offset) as any[]
}

export function getAllDocuments() {
  return db.prepare("SELECT * FROM documents").all() as any[]
}

export function getDocumentCount(userId: number) {
  const result = db.prepare("SELECT COUNT(*) as count FROM documents WHERE user_id = ?").get(userId) as any
  return result.count
}

export function getDocument(id: number) {
  return db.prepare("SELECT * FROM documents WHERE id = ?").get(id) as any
}

export function createDocument(
  userId: number,
  filename: string,
  content: string,
  pageCount: number,
  sizeBytes: number,
  isPrivate: boolean,
  shareToken: string | null,
) {
  const result = db
    .prepare(
      "INSERT INTO documents (user_id, filename, content, page_count, size_bytes, is_private, share_token) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .run(userId, filename, content, pageCount, sizeBytes, isPrivate ? 1 : 0, shareToken)
  return result.lastInsertRowid
}

export function deleteDocument(id: number) {
  db.prepare("DELETE FROM documents WHERE id = ?").run(id)
}

export function createEmbedding(documentId: number, pageNumber: number, content: string, embedding: number[]) {
  const result = db
    .prepare("INSERT INTO embeddings (document_id, page_number, content, embedding) VALUES (?, ?, ?, ?)")
    .run(documentId, pageNumber, content, JSON.stringify(embedding))
  return result.lastInsertRowid
}

export function getEmbeddings(documentId?: number) {
  if (documentId) {
    return db.prepare("SELECT * FROM embeddings WHERE document_id = ?").all(documentId) as any[]
  }
  return db.prepare("SELECT * FROM embeddings").all() as any[]
}

export function clearEmbeddings() {
  db.prepare("DELETE FROM embeddings").run()
}

export function getQueryCache(queryHash: string) {
  const now = new Date().toISOString()
  return db.prepare("SELECT * FROM query_cache WHERE query_hash = ? AND expires_at > ?").get(queryHash, now) as any
}

export function setQueryCache(queryHash: string, query: string, response: string) {
  const expiresAt = new Date(Date.now() + 60000).toISOString() // 60 seconds
  db.prepare("INSERT OR REPLACE INTO query_cache (query_hash, query, response, expires_at) VALUES (?, ?, ?, ?)").run(
    queryHash,
    query,
    response,
    expiresAt,
  )
}

export function checkRateLimit(userId: number, endpoint: string, limit: number): boolean {
  const windowStart = new Date(Date.now() - 60000).toISOString() // 1 minute window

  // Clean old entries
  db.prepare("DELETE FROM rate_limits WHERE window_start < ?").run(windowStart)

  // Get current count
  const result = db
    .prepare("SELECT request_count FROM rate_limits WHERE user_id = ? AND endpoint = ? AND window_start > ?")
    .get(userId, endpoint, windowStart) as any

  if (!result) {
    // First request in window
    db.prepare("INSERT INTO rate_limits (user_id, endpoint, request_count) VALUES (?, ?, 1)").run(userId, endpoint)
    return true
  }

  if (result.request_count >= limit) {
    return false
  }

  // Increment count
  db.prepare("UPDATE rate_limits SET request_count = request_count + 1 WHERE user_id = ? AND endpoint = ?").run(
    userId,
    endpoint,
  )
  return true
}

export function checkIdempotencyKey(key: string, userId: number) {
  return db.prepare("SELECT * FROM idempotency_keys WHERE key = ? AND user_id = ?").get(key, userId) as any
}

export function setIdempotencyKey(key: string, userId: number, response: string) {
  db.prepare("INSERT INTO idempotency_keys (key, user_id, response) VALUES (?, ?, ?)").run(key, userId, response)
}

export function getIndexStats() {
  const docCount = db.prepare("SELECT COUNT(*) as count FROM documents").get() as any
  const embeddingCount = db.prepare("SELECT COUNT(*) as count FROM embeddings").get() as any
  const totalSize = db.prepare("SELECT SUM(size_bytes) as total FROM documents").get() as any

  return {
    documentCount: docCount.count,
    embeddingCount: embeddingCount.count,
    totalSizeBytes: totalSize.total || 0,
  }
}
