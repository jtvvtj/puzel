import * as React from "react"

import { Button } from "@reg/shadcn/button/button"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@reg/shadcn/message-scroller/message-scroller"

type Mensaje = { id: string; autor: "yo" | "ana"; texto: string }

const iniciales: Mensaje[] = [
  { id: "m1", autor: "ana", texto: "¡Hola! ¿Pudiste revisar el borrador del informe?" },
  { id: "m2", autor: "yo", texto: "Sí, lo leí anoche. Está muy completo." },
  { id: "m3", autor: "ana", texto: "Genial. ¿Te parece bien la sección de presupuesto?" },
  { id: "m4", autor: "yo", texto: "Le agregaría una tabla con los gastos por trimestre." },
  { id: "m5", autor: "ana", texto: "Buena idea, la preparo hoy mismo." },
  { id: "m6", autor: "yo", texto: "Perfecto. Yo me encargo de las conclusiones." },
  { id: "m7", autor: "ana", texto: "¿Lo enviamos al cliente el viernes?" },
  { id: "m8", autor: "yo", texto: "Sí, el viernes a primera hora." },
]

const respuestas = [
  "Anotado, te aviso cuando esté listo.",
  "¿Necesitas algo más de mi parte?",
  "Acabo de subir la tabla a la carpeta compartida.",
  "Gracias, ¡buen trabajo!",
]

export default function MessageScrollerDemo() {
  const [mensajes, setMensajes] = React.useState(iniciales)

  const agregar = () =>
    setMensajes((actuales) => [
      ...actuales,
      {
        id: `m${actuales.length + 1}`,
        autor: actuales.length % 2 === 0 ? "ana" : "yo",
        texto: respuestas[actuales.length % respuestas.length],
      },
    ])

  return (
    <div className="flex h-72 w-full max-w-sm flex-col gap-2">
      <MessageScrollerProvider>
        <MessageScroller className="rounded-lg border">
          <MessageScrollerViewport aria-label="Conversación con Ana">
            <MessageScrollerContent className="gap-3 p-4">
              {mensajes.map((mensaje) => (
                <MessageScrollerItem
                  key={mensaje.id}
                  messageId={mensaje.id}
                  className={mensaje.autor === "yo" ? "self-end" : "self-start"}
                >
                  <p
                    className={
                      "max-w-60 rounded-2xl px-3 py-2 text-sm " +
                      (mensaje.autor === "yo"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground")
                    }
                  >
                    {mensaje.texto}
                  </p>
                </MessageScrollerItem>
              ))}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      <Button size="sm" variant="outline" className="self-start" onClick={agregar}>
        Añadir mensaje
      </Button>
    </div>
  )
}
