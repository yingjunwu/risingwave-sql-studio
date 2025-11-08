import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Info } from "lucide-react"

export function BannerSourceVsTable() {
  return (
    <Alert>
      <Info className="h-4 w-4" />
      <AlertTitle>Source vs Table</AlertTitle>
      <AlertDescription className="text-sm space-y-1">
        <p>
          <strong>Source</strong> - Stream of events, not stored by default.
        </p>
        <p>
          <strong>Table</strong> - Persisted state for CDC or upsert pipelines.
        </p>
      </AlertDescription>
    </Alert>
  )
}
