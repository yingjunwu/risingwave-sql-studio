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
      <div className="bg-amber-50 border-b border-amber-200 px-6 py-3">
        <div className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <div className="flex-1">
            <p className="text-sm text-amber-900 font-medium">
              This tool is in Public Preview and may contain errors or inaccuracies.
            </p>
            <p className="text-sm text-amber-800 mt-1">
              Please refer to the{" "}
              <a
                href="https://docs.risingwave.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-medium hover:text-amber-900"
              >
                official RisingWave documentation
              </a>{" "}
              for accurate and up-to-date information.
            </p>
          </div>
        </div>
      </div>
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
