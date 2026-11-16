import { IconFileZip } from "@tabler/icons-react"

import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@reg/hextaui/attachment/attachment"

const archivos = [
  { nombre: "facturas-enero.zip", peso: "12 MB" },
  { nombre: "facturas-febrero.zip", peso: "9,4 MB" },
  { nombre: "fotos-evento.zip", peso: "48 MB" },
  { nombre: "contratos-2026.zip", peso: "3,1 MB" },
  { nombre: "respaldo-web.zip", peso: "120 MB" },
  { nombre: "planos-oficina.zip", peso: "22 MB" },
]

export default function AttachmentGroupDemo() {
  return (
    <div className="w-full max-w-md">
      <AttachmentGroup className="w-full rounded-lg border">
        {archivos.map((archivo) => (
          <Attachment key={archivo.nombre}>
            <AttachmentMedia>
              <IconFileZip />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{archivo.nombre}</AttachmentTitle>
              <AttachmentDescription>ZIP · {archivo.peso}</AttachmentDescription>
            </AttachmentContent>
          </Attachment>
        ))}
      </AttachmentGroup>
    </div>
  )
}
