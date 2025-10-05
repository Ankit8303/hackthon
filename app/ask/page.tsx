"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { NavBar } from "@/components/nav-bar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { apiClient } from "@/lib/api-client"
import { Send, FileText, Sparkles, Clock, TrendingUp } from "lucide-react"
import { useRouter } from "next/navigation"

interface Source {
  documentId: number
  documentName: string
  pageNumber: number
  snippet: string
  relevanceScore: number
}

interface QueryResult {
  query: string
  answer: string
  sources: Source[]
  timestamp: string
}

export default function AskPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [k, setK] = useState(5)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<QueryResult | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/")
    }
  }, [user, isLoading, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return

    try {
      setLoading(true)
      setError("")
      const response = await apiClient.ask(query, k)
      setResult(response)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Query failed")
    } finally {
      setLoading(false)
    }
  }

  if (isLoading || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <NavBar />
      <div className="mx-auto max-w-5xl p-6 space-y-8 animate-fade-in">
        <div className="space-y-3 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
            <Sparkles className="h-4 w-4" />
            AI-Powered Search
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Ask Questions</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Query your documents using semantic search and get instant, accurate answers
          </p>
        </div>

        <Card className="border-border/50 shadow-xl shadow-primary/10 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-gradient-to-br from-primary to-chart-3 p-2">
                <Sparkles className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <CardTitle className="text-xl">Ask a Question</CardTitle>
                <CardDescription>Get answers from your document library</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label htmlFor="query" className="text-sm font-medium">
                  Your Question
                </label>
                <Input
                  id="query"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="What is the main topic of the documents?"
                  className="text-base h-12"
                />
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <label htmlFor="k" className="text-sm font-medium whitespace-nowrap">
                    Number of results:
                  </label>
                  <Input
                    id="k"
                    type="number"
                    min="1"
                    max="20"
                    value={k}
                    onChange={(e) => setK(Number.parseInt(e.target.value))}
                    className="w-20 h-10"
                  />
                </div>
                <Button type="submit" disabled={loading || !query.trim()} className="h-11 px-6 sm:ml-auto">
                  {loading ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Ask Question
                    </>
                  )}
                </Button>
              </div>
              {error && (
                <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {result && (
          <div className="space-y-6 animate-fade-in">
            <Card className="border-primary/20 shadow-xl shadow-primary/10 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <CardTitle className="text-xl">Answer</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-lg leading-relaxed">{result.answer}</p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border">
                  <Clock className="h-3 w-3" />
                  <span>Answered at {new Date(result.timestamp).toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                <h2 className="text-2xl font-semibold">Sources</h2>
                <span className="text-sm text-muted-foreground">({result.sources.length} found)</span>
              </div>
              {result.sources.length === 0 ? (
                <Card className="border-dashed border-2">
                  <CardContent className="py-12 text-center">
                    <FileText className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                    <p className="text-muted-foreground">No sources found for this query</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {result.sources.map((source, idx) => (
                    <Card
                      key={idx}
                      className="border-border/50 shadow-md hover:shadow-lg hover:shadow-primary/5 transition-all duration-300 backdrop-blur-sm animate-fade-in"
                      style={{ animationDelay: `${idx * 100}ms` }}
                    >
                      <CardContent className="pt-6 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                              <FileText className="h-4 w-4 text-primary" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="font-semibold truncate">{source.documentName}</p>
                              <p className="text-sm text-muted-foreground">Page {source.pageNumber}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 rounded-full bg-gradient-to-r from-primary/20 to-chart-3/20 px-3 py-1.5 shrink-0">
                            <TrendingUp className="h-3 w-3 text-primary" />
                            <span className="text-xs font-semibold text-primary">
                              {Math.round(source.relevanceScore * 100)}%
                            </span>
                          </div>
                        </div>
                        <div className="rounded-lg bg-muted/50 p-4 border border-border/50">
                          <p className="text-sm leading-relaxed">{source.snippet}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
