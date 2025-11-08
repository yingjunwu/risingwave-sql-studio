"use client"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { connectorRegistry } from "@/lib/connector-registry"

interface TopBarProps {
  kind: "source" | "sink" | "table"
  onKindChange: (kind: "source" | "sink" | "table") => void
  connectorId: string
  onConnectorChange: (id: string) => void
  sqlTabs: Array<{ id: string; label: string; sql: string }>
}

export function TopBar({ kind, onKindChange, connectorId, onConnectorChange }: TopBarProps) {
  const availableConnectors = connectorRegistry.filter((c) => c.kind === kind)

  return (
    <header className="border-b border-border bg-card">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-6">
          <h1 className="text-xl font-semibold text-foreground">RisingWave SQL Studio</h1>
          <div className="flex gap-2 p-1 bg-muted rounded-lg">
            <button
              onClick={() => onKindChange("source")}
              className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                kind === "source"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Source
            </button>
            <button
              onClick={() => onKindChange("sink")}
              className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                kind === "sink"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sink
            </button>
            <button
              onClick={() => onKindChange("table")}
              className={`px-4 py-1.5 rounded text-sm font-medium transition-colors ${
                kind === "table"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Iceberg Tables
            </button>
          </div>
          {availableConnectors.length > 1 && (
            <Select value={connectorId} onValueChange={onConnectorChange}>
              <SelectTrigger className="w-[220px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableConnectors.map((connector) => (
                  <SelectItem key={connector.id} value={connector.id}>
                    {connector.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>
    </header>
  )
}
