"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { TopBar } from "@/components/top-bar"
import { FormRenderer } from "@/components/form-renderer"
import { SqlPreview } from "@/components/sql-preview"
import { connectorRegistry } from "@/lib/connector-registry"
import { useLocalStorage } from "@/hooks/use-local-storage"

export default function SQLStudioPage() {
  const router = useRouter()
  const [kind, setKind] = useLocalStorage<"source" | "sink" | "table">("rw-kind", "source") // Added "table" to kind type
  const [activeConnectorId, setActiveConnectorId] = useLocalStorage<string>("rw-connector", "kafka")
  const [formData, setFormData] = useLocalStorage<Record<string, any>>("rw-form-data", {})
  const [sqlTabs, setSqlTabs] = useState<Array<{ id: string; label: string; sql: string }>>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  const activePlugin = connectorRegistry.find((p) => p.id === activeConnectorId)

  useEffect(() => {
    router.push("/source/kafka")
  }, [router])

  useEffect(() => {
    const availableConnectors = connectorRegistry.filter((c) => c.kind === kind)
    if (availableConnectors.length === 1) {
      setActiveConnectorId(availableConnectors[0].id)
    } else if (availableConnectors.length > 0 && !availableConnectors.find((c) => c.id === activeConnectorId)) {
      // If current connector doesn't match kind, switch to first available
      setActiveConnectorId(availableConnectors[0].id)
    }
  }, [kind, activeConnectorId, setActiveConnectorId])

  // Generate SQL whenever form data changes
  useEffect(() => {
    if (activePlugin) {
      const result = activePlugin.generate(formData[activeConnectorId] || {})
      setSqlTabs(result.sqlTabs)
      setErrors(result.errors || {})
    }
  }, [activePlugin, formData, activeConnectorId])

  const handleConnectorChange = (newConnectorId: string) => {
    setActiveConnectorId(newConnectorId)
    const newPlugin = connectorRegistry.find((p) => p.id === newConnectorId)
    if (newPlugin) {
      setKind(newPlugin.kind)
    }
    setValidationErrors({})
  }

  const handleFormChange = (data: any) => {
    setFormData((prev) => ({
      ...prev,
      [activeConnectorId]: data,
    }))
  }

  const handleReset = () => {
    setFormData((prev) => ({
      ...prev,
      [activeConnectorId]: {},
    }))
    setValidationErrors({})
  }

  const handleVerify = () => {
    if (!activePlugin) return

    const currentFormData = formData[activeConnectorId] || {}
    const newValidationErrors: Record<string, string> = {}

    // Check all fields in all steps
    activePlugin.steps.forEach((step) => {
      step.fields.forEach((field) => {
        // Check if field should be shown
        if ("showIf" in field && field.showIf && !field.showIf(currentFormData)) {
          return
        }

        // Check if field is required
        const isRequired =
          "required" in field &&
          field.required &&
          (typeof field.required === "function" ? field.required(currentFormData) : true)

        if (isRequired) {
          const value = currentFormData[field.key]

          // Check if value is missing or empty
          if (value === undefined || value === null || value === "") {
            newValidationErrors[field.key] = `${field.label} is required`
          } else if (field.kind === "brokerlist" && Array.isArray(value)) {
            // Check if broker list has at least one non-empty entry
            if (value.length === 0 || value.every((v) => !v || v.trim() === "")) {
              newValidationErrors[field.key] = `${field.label} must have at least one broker`
            }
          }
        }
      })
    })

    setValidationErrors(newValidationErrors)

    // Show toast notification
    if (Object.keys(newValidationErrors).length === 0) {
      console.log("[v0] Validation passed: All required fields are filled")
    } else {
      console.log("[v0] Validation failed:", newValidationErrors)
      // Scroll to first error field
      const firstErrorKey = Object.keys(newValidationErrors)[0]
      const element = document.getElementById(firstErrorKey)
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" })
      }
    }
  }

  return (
    <div className="h-screen flex flex-col bg-white">
      <TopBar
        kind={kind}
        onKindChange={setKind}
        connectorId={activeConnectorId}
        onConnectorChange={handleConnectorChange}
        sqlTabs={sqlTabs}
      />
      <div className="flex-1 flex overflow-hidden">
        <div className="w-1/2 border-r border-border overflow-y-auto">
          {activePlugin && (
            <FormRenderer
              plugin={activePlugin}
              formData={formData[activeConnectorId] || {}}
              onChange={handleFormChange}
              errors={{ ...errors, ...validationErrors }}
              onReset={handleReset}
            />
          )}
        </div>
        <div className="w-1/2 overflow-hidden">
          <SqlPreview tabs={sqlTabs} connectorId={activeConnectorId} onVerify={handleVerify} />
        </div>
      </div>
    </div>
  )
}
