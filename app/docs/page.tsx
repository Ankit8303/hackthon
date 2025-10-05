"use client"

import type React from "react"
import { Lock } from "lucide-react"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { NavBar } from "@/components/nav-bar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { apiClient } from "@/lib/api-client"
import { Upload, FileText, ChevronLeft, ChevronRight, Calendar, HardDrive } from "lucide-react"
import { useRouter } from "next/navigation"

interface Document {
  id: number
  filename: string
  pageCount: number
  sizeBytes: number
  isPrivate: boolean
  createdAt: string
}

export default function DocsPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [isPrivate, setIsPrivate] = useState(true)
  const [pagination, setPagination] = useState({ limit: 10, offset: 0, total: 0, hasMore: false })

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (user) {
      loadDocuments()
    }
  }, [user, pagination.offset])

  const loadDocuments = async () => {
    try {
      setLoading(true)
      const response = await apiClient.getDocuments(pagination.limit, pagination.offset)
      setDocuments(response.documents)
      setPagination((prev) => ({ ...prev, ...response.pagination }))
    } catch (error) {
      console.error("[v0] Failed to load documents:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return

    try {
      setUploading(true)
      await apiClient.uploadDocument(file, isPrivate)
      setFile(null)
      loadDocuments()
    } catch (error) {
      console.error("[v0] Upload failed:", error)
      alert(error instanceof Error ? error.message : "Upload failed")
    } finally {
      setUploading(false)
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i]
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  if (isLoading || !user) {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <NavBar />
      <div className="mx-auto max-w-7xl p-6 space-y-8 animate-fade-in">
        <div className="space-y-3">
          <h1 className="text-4xl font-bold tracking-tight">Documents</h1>
          <p className="text-lg text-muted-foreground">Upload and manage your documents for intelligent Q&A</p>
        </div>

        <Card className="border-border/50 shadow-lg shadow-primary/5 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-primary/10 p-2">
                <Upload className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle>Upload Document</CardTitle>
                <CardDescription>Add text files to your knowledge base</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="flex flex-col gap-4 sm:flex-row">
                <Input
                  type="file"
                  accept=".txt,.md,.doc,.docx"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="flex-1 h-11"
                />
                <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 cursor-pointer hover:bg-accent transition-colors">
                  <input
                    type="checkbox"
                    checked={isPrivate}
                    onChange={(e) => setIsPrivate(e.target.checked)}
                    className="h-4 w-4 rounded border-border text-primary focus:ring-2 focus:ring-primary focus:ring-offset-2"
                  />
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Private</span>
                </label>
              </div>
              <Button type="submit" disabled={!file || uploading} className="h-11 px-6">
                <Upload className="mr-2 h-4 w-4" />
                {uploading ? "Uploading..." : "Upload Document"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">Your Library</h2>
            <div className="flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2">
              <FileText className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium text-primary">
                {pagination.total} document{pagination.total !== 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
              <p className="text-muted-foreground">Loading your documents...</p>
            </div>
          ) : documents.length === 0 ? (
            <Card className="border-dashed border-2 border-border/50">
              <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
                <div className="rounded-full bg-primary/10 p-6">
                  <FileText className="h-12 w-12 text-primary" />
                </div>
                <div className="text-center space-y-2">
                  <h3 className="text-xl font-semibold">No documents yet</h3>
                  <p className="text-muted-foreground max-w-sm">
                    Upload your first document to get started with AI-powered Q&A
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {documents.map((doc, idx) => (
                  <Card
                    key={doc.id}
                    className="group border-border/50 shadow-md hover:shadow-xl hover:shadow-primary/10 transition-all duration-300 hover:-translate-y-1 backdrop-blur-sm animate-fade-in"
                    style={{ animationDelay: `${idx * 50}ms` }}
                  >
                    <CardHeader className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="rounded-lg bg-primary/10 p-3 group-hover:bg-primary/20 transition-colors">
                          <FileText className="h-6 w-6 text-primary" />
                        </div>
                        {doc.isPrivate && (
                          <div className="flex items-center gap-1 rounded-full bg-secondary px-3 py-1">
                            <Lock className="h-3 w-3" />
                            <span className="text-xs font-medium">Private</span>
                          </div>
                        )}
                      </div>
                      <CardTitle className="text-base leading-tight line-clamp-2">{doc.filename}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <FileText className="h-4 w-4" />
                          <span>{doc.pageCount} pages</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <HardDrive className="h-4 w-4" />
                          <span>{formatBytes(doc.sizeBytes)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-4 w-4" />
                          <span>{formatDate(doc.createdAt)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {(pagination.offset > 0 || pagination.hasMore) && (
                <div className="flex items-center justify-center gap-3 pt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPagination((prev) => ({ ...prev, offset: Math.max(0, prev.offset - prev.limit) }))
                    }
                    disabled={pagination.offset === 0}
                    className="h-10 px-4"
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Previous
                  </Button>
                  <div className="flex items-center gap-2 rounded-lg bg-muted px-4 py-2">
                    <span className="text-sm font-medium">
                      {pagination.offset + 1} - {Math.min(pagination.offset + pagination.limit, pagination.total)}
                    </span>
                    <span className="text-sm text-muted-foreground">of {pagination.total}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPagination((prev) => ({ ...prev, offset: prev.offset + prev.limit }))}
                    disabled={!pagination.hasMore}
                    className="h-10 px-4"
                  >
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
