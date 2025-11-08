import type React from "react"
import { ExternalLink } from "lucide-react"

interface DocsLinkProps {
  href: string
  children: React.ReactNode
}

export function DocsLink({ href, children }: DocsLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
    >
      {children}
      <ExternalLink className="h-3 w-3" />
    </a>
  )
}
