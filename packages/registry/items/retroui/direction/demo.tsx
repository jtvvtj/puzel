import { DirectionProvider, useDirection } from "@reg/retroui/direction/direction"

function Tarjeta({ titulo, texto }: { titulo: string; texto: string }) {
  const dir = useDirection()
  return (
    <div dir={dir} className="w-64 border-2 bg-card p-4 shadow-md">
      <p className="font-head text-xs text-muted-foreground">dir = "{dir}"</p>
      <h3 className="mt-1 font-head text-lg">{titulo}</h3>
      <p className="text-sm">{texto}</p>
    </div>
  )
}

export default function DirectionDemo() {
  return (
    <div className="flex flex-wrap gap-6">
      <DirectionProvider direction="ltr">
        <Tarjeta titulo="Izquierda a derecha" texto="El contenido fluye de izquierda a derecha." />
      </DirectionProvider>
      <DirectionProvider direction="rtl">
        <Tarjeta titulo="مرحبا بالعالم" texto="يتدفق المحتوى من اليمين إلى اليسار." />
      </DirectionProvider>
    </div>
  )
}
