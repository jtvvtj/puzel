import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
} from "@reg/shadcn/bubble/bubble"

export default function BubbleDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <BubbleGroup>
        <Bubble variant="muted">
          <BubbleContent>¡Hola! ¿Revisaste el diseño nuevo del panel?</BubbleContent>
        </Bubble>
        <Bubble variant="muted">
          <BubbleContent>Subí la versión con modo oscuro 🌙</BubbleContent>
        </Bubble>
      </BubbleGroup>
      <BubbleGroup>
        <Bubble align="end">
          <BubbleContent>Sí, me encantó. Las tarjetas se ven mucho más limpias.</BubbleContent>
          <BubbleReactions>❤️ 2</BubbleReactions>
        </Bubble>
      </BubbleGroup>
      <BubbleGroup className="pt-2">
        <Bubble variant="tinted">
          <BubbleContent>¿Lo publicamos el lunes?</BubbleContent>
        </Bubble>
        <Bubble variant="outline" align="end">
          <BubbleContent>Perfecto, lo dejo programado.</BubbleContent>
        </Bubble>
      </BubbleGroup>
    </div>
  )
}
