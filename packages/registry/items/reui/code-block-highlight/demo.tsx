import { useEffect, useState, type CSSProperties } from "react"

import {
  highlightCode,
  type CodeBlockLine,
} from "@reg/reui/code-block-highlight/code-block-highlight"

const codigo = `import { useState } from "react"

// Contador sencillo con estado local
export function Contador() {
  const [total, setTotal] = useState(0)
  return (
    <button onClick={() => setTotal(total + 1)}>
      Clics: {total}
    </button>
  )
}`

export default function CodeBlockHighlightDemo() {
  const [lineas, setLineas] = useState<CodeBlockLine[] | null>(null)

  useEffect(() => {
    let activo = true
    highlightCode(codigo, { language: "tsx", highlightedLines: [5] }).then(
      (resultado) => {
        if (activo) setLineas(resultado)
      }
    )
    return () => {
      activo = false
    }
  }, [])

  return (
    <div className="w-full max-w-lg overflow-hidden rounded-lg border bg-muted/30">
      <div className="border-b px-4 py-2 text-xs text-muted-foreground">
        contador.tsx · resaltado con shiki
      </div>
      <pre className="overflow-x-auto py-3 font-mono text-[13px] leading-6">
        {lineas === null ? (
          <code className="block px-4 text-muted-foreground">Resaltando…</code>
        ) : (
          lineas.map((linea) => (
            <code
              key={linea.number}
              className={
                "flex px-4 " +
                (linea.state?.highlighted ? "bg-primary/10" : "")
              }
            >
              <span className="mr-4 w-5 shrink-0 text-right text-muted-foreground/60 select-none">
                {linea.number}
              </span>
              <span>
                {linea.tokens.length === 0
                  ? " "
                  : linea.tokens.map((token, i) => (
                      <span
                        key={i}
                        className="text-(--tok-l) dark:text-(--tok-d)"
                        style={
                          {
                            "--tok-l": token.color ?? "inherit",
                            "--tok-d": token.colorDark ?? token.color ?? "inherit",
                            fontStyle:
                              token.fontStyle === "italic" ? "italic" : undefined,
                            fontWeight:
                              token.fontStyle === "bold" ? 600 : undefined,
                          } as CSSProperties
                        }
                      >
                        {token.content}
                      </span>
                    ))}
              </span>
            </code>
          ))
        )}
      </pre>
    </div>
  )
}
