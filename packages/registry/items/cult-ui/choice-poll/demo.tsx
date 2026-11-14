import { useState } from "react"
import { ChoicePoll } from "@reg/cult-ui/choice-poll/choice-poll"

const opciones = [
  { value: "react", label: "React" },
  { value: "vue", label: "Vue" },
  { value: "svelte", label: "Svelte" },
  { value: "solid", label: "Solid" },
]

const votos: Record<string, number> = { react: 128, vue: 64, svelte: 41, solid: 17 }

export default function ChoicePollDemo() {
  const [value, setValue] = useState<string | string[]>("")
  const haVotado = typeof value === "string" ? value !== "" : value.length > 0
  return (
    <div className="w-full max-w-md">
      <ChoicePoll.Root
        value={value}
        onValueChange={setValue}
        votes={votos}
        hasVoted={haVotado}
        showResults={haVotado}
        className="rounded-xl border p-5"
      >
        <ChoicePoll.Header>
          <ChoicePoll.Title>¿Qué framework usas más?</ChoicePoll.Title>
          <ChoicePoll.Description>Elige una opción para ver los resultados.</ChoicePoll.Description>
        </ChoicePoll.Header>
        <ChoicePoll.Options>
          {opciones.map((o) => (
            <ChoicePoll.Option key={o.value} value={o.value}>
              <ChoicePoll.Indicator />
              <ChoicePoll.Label>{o.label}</ChoicePoll.Label>
              <ChoicePoll.Percentage />
              <ChoicePoll.Progress />
            </ChoicePoll.Option>
          ))}
        </ChoicePoll.Options>
        <ChoicePoll.Footer />
      </ChoicePoll.Root>
    </div>
  )
}
