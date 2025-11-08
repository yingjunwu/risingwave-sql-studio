"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { TopBar } from "@/components/top-bar"
import { FormRenderer } from "@/components/form-renderer"
import { SqlPreview } from "@/components/sql-preview"
import { connectorRegistry } from "@/lib/connector-registry"
import { useLocalStorage } from "@/hooks/use-local-storage"

export default function ConnectorPage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const kind = params.kind as "source" | "sink" | "table"
  const connectorId = params.connector as string

  const [formData, setFormData] = useLocalStorage<Record<string, any>>("rw-form-data", {})
  const [sqlTabs, setSqlTabs] = useState<Array<{ id: string; label: string; sql: string }>>([])
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  const activePlugin = connectorRegistry.find((p) => p.id === connectorId && p.kind === kind)

  useEffect(() => {
    if (!activePlugin) {
      const availableConnectors = connectorRegistry.filter((c) => c.kind === kind)
      if (availableConnectors.length > 0) {
        router.push(`/${kind}/${availableConnectors[0].id}`)
      }
    }
  }, [activePlugin, kind, router])

  useEffect(() => {
    if (activePlugin) {
      const result = activePlugin.generate(formData[connectorId] || {})
      setSqlTabs(result.sqlTabs)
      setErrors(result.errors || {})
    }
  }, [activePlugin, formData, connectorId])

  useEffect(() => {
    const dataParam = searchParams.get("data")
    if (dataParam && activePlugin) {
      try {
        const decoded = decodeURIComponent(atob(dataParam))
        const sharedData = JSON.parse(decoded)

        setFormData((prev) => ({
          ...prev,
          [connectorId]: sharedData,
        }))

        // Remove the data parameter from URL after loading
        const url = new URL(window.location.href)
        url.searchParams.delete("data")
        window.history.replaceState({}, "", url.toString())
      } catch (error) {
        console.error("[v0] Failed to load shared data:", error)
      }
    }
  }, [searchParams, connectorId, activePlugin, setFormData])

  const handleKindChange = (newKind: "source" | "sink" | "table") => {
    const availableConnectors = connectorRegistry.filter((c) => c.kind === newKind)
    if (availableConnectors.length > 0) {
      router.push(`/${newKind}/${availableConnectors[0].id}`)
    }
  }

  const handleConnectorChange = (newConnectorId: string) => {
    router.push(`/${kind}/${newConnectorId}`)
    setValidationErrors({})
  }

  const handleFormChange = (data: any) => {
    setFormData((prev) => ({
      ...prev,
      [connectorId]: data,
    }))
  }

  const handleReset = () => {
    setFormData((prev) => ({
      ...prev,
      [connectorId]: {},
    }))
    setValidationErrors({})
  }

  const handleVerify = () => {
    if (!activePlugin) return

    const currentFormData = formData[connectorId] || {}
    const newValidationErrors: Record<string, string> = {}

    activePlugin.steps.forEach((step) => {
      step.fields.forEach((field) => {
        if ("showIf" in field && field.showIf && !field.showIf(currentFormData)) {
          return
        }

        const isRequired =
          "required" in field &&
          field.required &&
          (typeof field.required === "function" ? field.required(currentFormData) : true)

        if (isRequired) {
          const value = currentFormData[field.key]

          if (value === undefined || value === null || value === "") {
            newValidationErrors[field.key] = `${field.label} is required`
          } else if (field.kind === "brokerlist" && Array.isArray(value)) {
            if (value.length === 0 || value.every((v) => !v || v.trim() === "")) {
              newValidationErrors[field.key] = `${field.label} must have at least one broker`
            }
          }
        }
      })
    })

    setValidationErrors(newValidationErrors)

    if (Object.keys(newValidationErrors).length === 0) {
      console.log("[v0] Validation passed: All required fields are filled")
    } else {
      console.log("[v0] Validation failed:", newValidationErrors)
      const firstErrorKey = Object.keys(newValidationErrors)[0]
      const element = document.getElementById(firstErrorKey)
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" })
      }
    }
  }

  if (!activePlugin) {
    return null
  }

  return (
    <div className="h-screen flex flex-col bg-white">
      <TopBar
        kind={kind}
        onKindChange={handleKindChange}
        connectorId={connectorId}
        onConnectorChange={handleConnectorChange}
        sqlTabs={sqlTabs}
      />
      <div className="flex-1 flex overflow-hidden">
        <div className="w-1/2 border-r border-border overflow-y-auto">
          <FormRenderer
            plugin={activePlugin}
            formData={formData[connectorId] || {}}
            onChange={handleFormChange}
            errors={{ ...errors, ...validationErrors }}
            onReset={handleReset}
          />
        </div>
        <div className="w-1/2 overflow-hidden">
          <SqlPreview
            tabs={sqlTabs}
            connectorId={connectorId}
            onVerify={handleVerify}
            formData={formData[connectorId] || {}}
          />
        </div>
      </div>
    </div>
  )
}
