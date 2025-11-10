"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Copy, CheckCircle2, Share2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface SqlPreviewProps {
  tabs: Array<{ id: string; label: string; sql: string }>
  connectorId: string
  onVerify: () => void
  formData: Record<string, any>
}

export function SqlPreview({ tabs, connectorId, onVerify, formData }: SqlPreviewProps) {
  const safeTabs = tabs || []
  const [activeTab, setActiveTab] = useState(safeTabs[0]?.id || "")
  const { toast } = useToast()

  const handleCopy = async () => {
    const activeTabData = safeTabs.find((tab) => tab.id === activeTab) || safeTabs[0]
    if (activeTabData?.sql) {
      await navigator.clipboard.writeText(activeTabData.sql)
      toast({
        title: "Copied to clipboard",
        description: "SQL statement has been copied",
      })
    }
  }

  const handleVerify = () => {
    onVerify()
  }

  const handleShare = async () => {
    try {
      // Encode form data to base64
      const dataString = JSON.stringify(formData)
      const encoded = btoa(encodeURIComponent(dataString))

      // Get current URL and add data parameter
      const url = new URL(window.location.href)
      url.searchParams.set("data", encoded)

      // Copy to clipboard
      await navigator.clipboard.writeText(url.toString())
      toast({
        title: "Share link copied",
        description: "Anyone with this link can view your configuration and SQL",
      })
    } catch (error) {
      toast({
        title: "Failed to create share link",
        description: "Please try again",
        variant: "destructive",
      })
    }
  }

  const highlightSQL = (sql: string) => {
    const tokens: Array<{ type: string; value: string }> = []
    let i = 0

    while (i < sql.length) {
      // Skip whitespace
      if (/\s/.test(sql[i])) {
        let whitespace = ""
        while (i < sql.length && /\s/.test(sql[i])) {
          whitespace += sql[i]
          i++
        }
        tokens.push({ type: "whitespace", value: whitespace })
        continue
      }

      // Comments (-- ...)
      if (sql[i] === "-" && sql[i + 1] === "-") {
        let comment = ""
        while (i < sql.length && sql[i] !== "\n") {
          comment += sql[i]
          i++
        }
        tokens.push({ type: "comment", value: comment })
        continue
      }

      // Strings ('...')
      if (sql[i] === "'") {
        let str = "'"
        i++
        while (i < sql.length) {
          if (sql[i] === "'") {
            str += "'"
            i++
            break
          }
          if (sql[i] === "\\" && i + 1 < sql.length) {
            str += sql[i] + sql[i + 1]
            i += 2
          } else {
            str += sql[i]
            i++
          }
        }
        tokens.push({ type: "string", value: str })
        continue
      }

      // Numbers
      if (/\d/.test(sql[i])) {
        let num = ""
        while (i < sql.length && /[\d.]/.test(sql[i])) {
          num += sql[i]
          i++
        }
        tokens.push({ type: "number", value: num })
        continue
      }

      // Keywords and identifiers
      if (/[a-zA-Z_]/.test(sql[i])) {
        let word = ""
        while (i < sql.length && /[a-zA-Z0-9_]/.test(sql[i])) {
          word += sql[i]
          i++
        }
        const keywords = [
          "CREATE",
          "SOURCE",
          "TABLE",
          "SINK",
          "WITH",
          "FROM",
          "AS",
          "SELECT",
          "WHERE",
          "INSERT",
          "UPDATE",
          "DELETE",
          "PRIMARY",
          "KEY",
          "FORMAT",
          "ENCODE",
          "VARCHAR",
          "INT",
          "INTEGER",
          "BIGINT",
          "TIMESTAMP",
          "BOOLEAN",
          "DECIMAL",
          "INCLUDE",
          "ROW",
          "SCHEMA",
          "REGISTRY",
        ]
        const isKeyword = keywords.includes(word.toUpperCase())
        tokens.push({ type: isKeyword ? "keyword" : "identifier", value: word })
        continue
      }

      // Operators and punctuation
      tokens.push({ type: "punctuation", value: sql[i] })
      i++
    }

    // Convert tokens to HTML
    return tokens
      .map((token) => {
        switch (token.type) {
          case "keyword":
            return `<span style="color: #0066CC; font-weight: 600;">${token.value}</span>`
          case "string":
            return `<span style="color: #22863a;">${token.value}</span>`
          case "comment":
            return `<span style="color: #6a737d; font-style: italic;">${token.value}</span>`
          case "number":
            return `<span style="color: #d73a49;">${token.value}</span>`
          case "identifier":
            return `<span style="color: #24292e;">${token.value}</span>`
          default:
            return token.value
        }
      })
      .join("")
  }

  if (safeTabs.length === 0 || safeTabs.every((tab) => !tab.sql || tab.sql.trim() === "")) {
    return (
      <div className="h-full flex flex-col bg-card">
        <div className="border-b border-border px-6 py-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">SQL Preview</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleVerify}>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Verify
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopy} disabled>
              <Copy className="mr-2 h-4 w-4" />
              Copy SQL
            </Button>
            <Button variant="outline" size="sm" onClick={handleShare}>
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </Button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-6 flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="mb-4 text-muted-foreground">
              <svg
                className="mx-auto h-12 w-12 mb-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4"
                />
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-foreground mb-2">Ready to Generate SQL</h4>
            <p className="text-sm text-muted-foreground mb-4">
              Fill in the required fields on the left to generate your RisingWave SQL statement. The preview will update
              automatically as you enter information.
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-left">
              <p className="text-xs font-medium text-blue-900 mb-2">💡 Quick Start:</p>
              <ul className="text-xs text-blue-800 space-y-1">
                <li>• Start with the required fields marked with red asterisks (*)</li>
                <li>• Use the Verify button to check for missing fields</li>
                <li>• Copy the generated SQL when ready</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-card">
      <div className="border-b border-border px-6 py-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">SQL Preview</h3>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleVerify}>
            <CheckCircle2 className="mr-2 h-4 w-4" />
            Verify
          </Button>
          <Button variant="outline" size="sm" onClick={handleCopy} disabled={!safeTabs[0]?.sql}>
            <Copy className="mr-2 h-4 w-4" />
            Copy SQL
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare}>
            <Share2 className="mr-2 h-4 w-4" />
            Share
          </Button>
        </div>
      </div>
      {safeTabs.length === 1 ? (
        <div className="flex-1 overflow-auto p-6">
          <pre className="bg-muted text-foreground p-4 rounded-lg text-sm overflow-x-auto font-mono border border-border">
            <code className="language-sql" dangerouslySetInnerHTML={{ __html: highlightSQL(safeTabs[0]?.sql || "") }} />
          </pre>
        </div>
      ) : (
        <Tabs value={activeTab || safeTabs[0]?.id || ""} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="mx-6 mt-4">
            {safeTabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {safeTabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id} className="flex-1 overflow-auto px-6 pb-6">
              <pre className="bg-muted text-foreground p-4 rounded-lg text-sm overflow-x-auto font-mono border border-border">
                <code className="language-sql" dangerouslySetInnerHTML={{ __html: highlightSQL(tab.sql) }} />
              </pre>
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}
