import { NextResponse } from "next/server"

export async function GET() {
  return NextResponse.json({
    name: "KnowledgeScout",
    version: "1.0.0",
    description: "Document Q&A system with semantic search",
    endpoints: [
      "POST /api/auth/register",
      "POST /api/auth/login",
      "POST /api/docs",
      "GET /api/docs",
      "GET /api/docs/:id",
      "POST /api/index/rebuild",
      "GET /api/index/stats",
      "POST /api/ask",
      "GET /api/health",
      "GET /api/_meta",
    ],
  })
}
