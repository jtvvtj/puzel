import { Button } from './button'

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 p-6">
      <Button variant="default">Empezar gratis</Button>
      <Button variant="neutral">Contactar</Button>
      <Button variant="outline">Ver demo</Button>
      <Button variant="secondary">Guardar</Button>
      <Button variant="ghost">Cancelar</Button>
      <Button variant="link">Ver más</Button>
      <Button variant="destructive">Eliminar</Button>
    </div>
  )
}
