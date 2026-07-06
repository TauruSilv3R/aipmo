import { useEffect, useState } from "react"
import { ArrowLeftIcon, DownloadIcon, FileTextIcon, LoaderCircleIcon } from "lucide-react"
import { api } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

export function DocumentPreview({ runId, fileName }: { runId: string; fileName: string }) {
  const [preview, setPreview] = useState<{ text: string; downloadUrl: string } | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    api.preview(runId, fileName).then(setPreview).catch((reason) => setError(reason.message))
  }, [runId, fileName])

  return (
    <main className="min-h-svh bg-muted">
      <header data-app-header className="sticky top-0 z-10 flex min-h-16 items-center gap-2 bg-background px-3 sm:gap-3 sm:px-6">
        <Button variant="ghost" size="icon" onClick={() => window.close()} aria-label="Close preview"><ArrowLeftIcon /></Button>
        <Separator orientation="vertical" className="h-5" />
        <FileTextIcon className="text-primary" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-semibold">{fileName}</h1>
          <p className="truncate text-xs text-muted-foreground">Generated file / {runId}</p>
        </div>
        {preview ? <Button asChild size="sm"><a href={preview.downloadUrl} aria-label="Download generated document"><DownloadIcon data-icon="inline-start" /><span className="hidden sm:inline">Download</span></a></Button> : null}
      </header>
      <div className="mx-auto max-w-5xl p-2 sm:p-8">
        <article className="min-h-[70svh] border bg-background p-4 shadow-sm sm:p-12">
          <div className="mb-6 flex flex-col items-start gap-2 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <Badge variant="secondary">Live extracted preview</Badge>
            <span className="text-xs text-muted-foreground">Content may be simplified; download for native Office formatting.</span>
          </div>
          {error ? <p className="text-sm text-primary">{error}</p> : null}
          {!preview && !error ? <div className="flex items-center gap-2 text-muted-foreground"><LoaderCircleIcon className="animate-spin" />Reading generated document...</div> : null}
          {preview ? <pre className="break-words whitespace-pre-wrap font-sans text-sm leading-7 text-foreground">{preview.text || "This document does not expose text preview content."}</pre> : null}
        </article>
      </div>
    </main>
  )
}
