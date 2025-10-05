"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { NavBar } from "@/components/nav-bar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { apiClient } from "@/lib/api-client"
import { Database, RefreshCw, BarChart3, Activity, Zap, HardDrive } from "lucide-react"
import { useRouter } from "next/navigation"

interface IndexStats {
  totalDocuments: number
  totalChunks: number
  totalVectors: number
  indexSize: string
  lastUpdated: string
}

export default function AdminPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState<IndexStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [rebuilding, setRebuilding] = useState(false)

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/")
    } else if (!isLoading && user && !user.isAdmin) {
      router.push("/docs")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user?.isAdmin) {
      loadStats()
    }
  }, [user])

  const loadStats = async () => {
    try {
      setLoading(true)
      const response = await apiClient.getIndexStats()
      setStats(response)
    } catch (error) {
      console.error("[v0] Failed to load stats:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleRebuild = async () => {
    if (!confirm("Are you sure you want to rebuild the entire index? This may take a while.")) {
      return
    }

    try {
      setRebuilding(true)
      await apiClient.rebuildIndex()
      await loadStats()
      alert("Index rebuilt successfully!")
    } catch (error) {
      console.error("[v0] Rebuild failed:", error)
      alert(error instanceof Error ? error.message : "Rebuild failed")
    } finally {
      setRebuilding(false)
    }
  }

  if (isLoading || !user || !user.isAdmin) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <NavBar />
      <div className="mx-auto max-w-7xl p-6 space-y-8 animate-fade-in">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
            <Activity className="h-4 w-4" />
            System Administration
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-lg text-muted-foreground">Manage your knowledge base and search index</p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="text-muted-foreground">Loading statistics...</p>
          </div>
        ) : stats ? (
          <div className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/50 shadow-lg shadow-primary/5 backdrop-blur-sm animate-fade-in">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription>Total Documents</CardDescription>
                    <div className="rounded-lg bg-primary/10 p-2">
                      <Database className="h-4 w-4 text-primary" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold">{stats.totalDocuments}</div>
                  <p className="text-xs text-muted-foreground mt-1">In knowledge base</p>
                </CardContent>
              </Card>

              <Card
                className="border-border/50 shadow-lg shadow-primary/5 backdrop-blur-sm animate-fade-in"
                style={{ animationDelay: "50ms" }}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription>Total Chunks</CardDescription>
                    <div className="rounded-lg bg-chart-2/10 p-2">
                      <BarChart3 className="h-4 w-4 text-chart-2" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold">{stats.totalChunks}</div>
                  <p className="text-xs text-muted-foreground mt-1">Text segments</p>
                </CardContent>
              </Card>

              <Card
                className="border-border/50 shadow-lg shadow-primary/5 backdrop-blur-sm animate-fade-in"
                style={{ animationDelay: "100ms" }}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription>Total Vectors</CardDescription>
                    <div className="rounded-lg bg-chart-3/10 p-2">
                      <Zap className="h-4 w-4 text-chart-3" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold">{stats.totalVectors}</div>
                  <p className="text-xs text-muted-foreground mt-1">Embeddings generated</p>
                </CardContent>
              </Card>

              <Card
                className="border-border/50 shadow-lg shadow-primary/5 backdrop-blur-sm animate-fade-in"
                style={{ animationDelay: "150ms" }}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardDescription>Index Size</CardDescription>
                    <div className="rounded-lg bg-chart-4/10 p-2">
                      <HardDrive className="h-4 w-4 text-chart-4" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold">{stats.indexSize}</div>
                  <p className="text-xs text-muted-foreground mt-1">Storage used</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border/50 shadow-lg shadow-primary/5 backdrop-blur-sm">
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-gradient-to-br from-primary to-chart-3 p-2">
                      <Database className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <div>
                      <CardTitle className="text-xl">Index Management</CardTitle>
                      <CardDescription className="mt-1">
                        Rebuild the search index to update embeddings for all documents
                      </CardDescription>
                    </div>
                  </div>
                  <Button onClick={handleRebuild} disabled={rebuilding} className="h-11 px-6 shrink-0">
                    <RefreshCw className={`mr-2 h-4 w-4 ${rebuilding ? "animate-spin" : ""}`} />
                    {rebuilding ? "Rebuilding..." : "Rebuild Index"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Activity className="h-4 w-4" />
                  <span>Last updated: {new Date(stats.lastUpdated).toLocaleString()}</span>
                </div>
                <div className="rounded-lg bg-muted/50 border border-border/50 p-5 space-y-3">
                  <p className="font-semibold text-foreground flex items-center gap-2">
                    <Zap className="h-4 w-4 text-primary" />
                    What does rebuilding do?
                  </p>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>Regenerates embeddings for all document chunks</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>Updates the vector search index</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>Improves search accuracy with latest models</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      <span>May take several minutes for large document sets</span>
                    </li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-lg shadow-primary/5 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-primary/10 p-2">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-xl">System Health</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="flex flex-col gap-3 rounded-lg border border-border/50 bg-card/50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Database</span>
                      <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-500 w-fit">
                      <Activity className="h-3 w-3" />
                      Healthy
                    </span>
                  </div>
                  <div className="flex flex-col gap-3 rounded-lg border border-border/50 bg-card/50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Search Index</span>
                      <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-500 w-fit">
                      <Zap className="h-3 w-3" />
                      Operational
                    </span>
                  </div>
                  <div className="flex flex-col gap-3 rounded-lg border border-border/50 bg-card/50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Embeddings</span>
                      <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-500 w-fit">
                      <Database className="h-3 w-3" />
                      Active
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <Card className="border-dashed border-2">
            <CardContent className="py-12 text-center text-muted-foreground">
              Failed to load statistics. Please try again.
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
