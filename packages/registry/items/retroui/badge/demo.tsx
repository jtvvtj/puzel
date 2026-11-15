import { Badge } from "@reg/retroui/badge/badge"

export default function BadgeDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge>Nuevo</Badge>
      <Badge variant="secondary">Beta</Badge>
      <Badge variant="outline">Borrador</Badge>
      <Badge variant="destructive">Agotado</Badge>
    </div>
  )
}
