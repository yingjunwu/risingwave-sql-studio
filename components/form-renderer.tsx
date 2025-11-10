"use client"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Plus, Trash2, RotateCcw } from "lucide-react"
import type { ConnectorPlugin, Field } from "@/lib/connector-registry"
import { useEffect } from "react"

interface FormRendererProps {
  plugin: ConnectorPlugin
  formData: Record<string, any>
  onChange: (data: Record<string, any>) => void
  errors: Record<string, string>
  onReset: () => void
}

export function FormRenderer({ plugin, formData, onChange, errors, onReset }: FormRendererProps) {
  useEffect(() => {
    const defaultValues: Record<string, any> = {}
    let hasDefaults = false

    plugin.steps.forEach((step) => {
      step.fields.forEach((field) => {
        if (field.kind === "checkbox" && field.defaultChecked && formData[field.key] === undefined) {
          defaultValues[field.key] = true
          hasDefaults = true
        }
      })
    })

    if (hasDefaults) {
      onChange({ ...formData, ...defaultValues })
    }
  }, [plugin.id]) // Only run when plugin changes

  const updateField = (key: string, value: any) => {
    onChange({ ...formData, [key]: value })
  }

  const renderField = (field: Field) => {
    if ("showIf" in field && field.showIf && !field.showIf(formData)) {
      return null
    }

    let value = formData[field.key]
    if (value === undefined && field.kind === "checkbox" && field.defaultChecked) {
      value = true
    }
    if (value === undefined) {
      value = ""
    }

    const error = errors[field.key]

    const isRequired = (field: Field): boolean => {
      if (!("required" in field) || !field.required) return false
      if (typeof field.required === "function") {
        return field.required(formData)
      }
      return field.required
    }

    switch (field.kind) {
      case "text":
        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>
              {field.label}
              {isRequired(field) && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Input
              id={field.key}
              value={value}
              onChange={(e) => updateField(field.key, e.target.value)}
              placeholder={field.placeholder}
              className={`bg-white ${error ? "border-destructive ring-2 ring-destructive/20" : ""}`}
            />
            {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>
        )

      case "password":
        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>
              {field.label}
              {isRequired(field) && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Input
              id={field.key}
              type="password"
              value={value}
              onChange={(e) => updateField(field.key, e.target.value)}
              className={`bg-white ${error ? "border-destructive ring-2 ring-destructive/20" : ""}`}
            />
            {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>
        )

      case "number":
        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>
              {field.label}
              {isRequired(field) && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Input
              id={field.key}
              type="number"
              value={value}
              onChange={(e) => updateField(field.key, e.target.value)}
              min={field.min}
              max={field.max}
              className={`bg-white ${error ? "border-destructive ring-2 ring-destructive/20" : ""}`}
            />
            {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>
        )

      case "select":
        const options = typeof field.options === "function" ? field.options(formData) : field.options

        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>
              {field.label}
              {isRequired(field) && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Select value={value} onValueChange={(v) => updateField(field.key, v)}>
              <SelectTrigger className={`bg-white ${error ? "border-destructive ring-2 ring-destructive/20" : ""}`}>
                <SelectValue placeholder={`Select ${field.label.toLowerCase()}`} />
              </SelectTrigger>
              <SelectContent>
                {options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>
        )

      case "checkbox":
        return (
          <div key={field.key} className="flex items-center space-x-2">
            <Checkbox
              id={field.key}
              checked={value === true}
              onCheckedChange={(checked) => updateField(field.key, checked)}
            />
            <Label htmlFor={field.key} className="text-sm font-normal cursor-pointer">
              {field.label}
            </Label>
            {field.help && <p className="text-xs text-muted-foreground ml-2">({field.help})</p>}
          </div>
        )

      case "kvlist":
        const kvList = (value as Array<{ key: string; value: string }>) || []
        return (
          <div key={field.key} className="space-y-2">
            <Label>{field.label}</Label>
            {kvList.map((kv, idx) => (
              <div key={idx} className="flex gap-2">
                <Input
                  placeholder="Key"
                  value={kv.key}
                  onChange={(e) => {
                    const newList = [...kvList]
                    newList[idx].key = e.target.value
                    updateField(field.key, newList)
                  }}
                  className="bg-white"
                />
                <Input
                  placeholder="Value"
                  value={kv.value}
                  onChange={(e) => {
                    const newList = [...kvList]
                    newList[idx].value = e.target.value
                    updateField(field.key, newList)
                  }}
                  className="bg-white"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    const newList = kvList.filter((_, i) => i !== idx)
                    updateField(field.key, newList)
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                updateField(field.key, [...kvList, { key: "", value: "" }])
              }}
            >
              <Plus className="mr-2 h-4 w-4" />
              Add {field.label}
            </Button>
            {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
          </div>
        )

      case "brokerlist":
        const brokerList = (value as string[]) || []
        return (
          <div key={field.key} className="space-y-2">
            <Label>
              {field.label}
              {isRequired(field) && <span className="text-destructive ml-1">*</span>}
            </Label>
            {brokerList.map((broker, idx) => (
              <div key={idx} className="flex gap-2">
                <Input
                  placeholder="host:port (e.g., broker1.example.com:9092)"
                  value={broker}
                  onChange={(e) => {
                    const newList = [...brokerList]
                    newList[idx] = e.target.value
                    updateField(field.key, newList)
                  }}
                  className={`flex-1 bg-white ${error ? "border-destructive ring-2 ring-destructive/20" : ""}`}
                />
                {brokerList.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      const newList = brokerList.filter((_, i) => i !== idx)
                      updateField(field.key, newList)
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
                {idx === brokerList.length - 1 && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      updateField(field.key, [...brokerList, ""])
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            {brokerList.length === 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  updateField(field.key, [""])
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Broker
              </Button>
            )}
            {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
            {error && <p className="text-xs text-destructive font-medium">{error}</p>}
          </div>
        )

      case "timestamp":
        const timestampValue = value || ""
        const dateValue = timestampValue ? new Date(Number(timestampValue)) : new Date()
        const formatDateTimeLocal = (date: Date) => {
          const year = date.getFullYear()
          const month = String(date.getMonth() + 1).padStart(2, "0")
          const day = String(date.getDate()).padStart(2, "0")
          const hours = String(date.getHours()).padStart(2, "0")
          const minutes = String(date.getMinutes()).padStart(2, "0")
          return `${year}-${month}-${day}T${hours}:${minutes}`
        }

        return (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={field.key}>{field.label}</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Input
                  type="datetime-local"
                  value={timestampValue ? formatDateTimeLocal(dateValue) : ""}
                  onChange={(e) => {
                    const selectedDate = new Date(e.target.value)
                    const millis = selectedDate.getTime()
                    updateField(field.key, millis.toString())
                  }}
                  className="bg-white"
                />
                <p className="text-xs text-muted-foreground mt-1">Select date and time</p>
              </div>
              <div>
                <Input
                  id={field.key}
                  type="number"
                  value={timestampValue}
                  onChange={(e) => updateField(field.key, e.target.value)}
                  placeholder="Milliseconds"
                  className="bg-white"
                />
                <p className="text-xs text-muted-foreground mt-1">Or enter milliseconds</p>
              </div>
            </div>
            {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">{plugin.label}</h2>
          <p className="text-sm text-muted-foreground mt-1">{plugin.description}</p>
        </div>
        <Button variant="outline" size="sm" onClick={onReset}>
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      </div>

      <div className="space-y-6">
        {plugin.steps.map((step, index) => (
          <div key={index} className="bg-muted/30 border rounded-lg p-6 space-y-4">
            <h3 className="text-xl font-semibold text-foreground">{step.title}</h3>
            {step.note && (
              <div className="bg-blue-50 dark:bg-blue-950/30 border-l-4 border-blue-500 px-4 py-3 rounded-r">
                <p className="text-sm text-blue-900 dark:text-blue-200 leading-relaxed">{step.note}</p>
              </div>
            )}
            <div className="space-y-4">{step.fields.map(renderField)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
