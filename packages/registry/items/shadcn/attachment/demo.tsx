import { FileText, ImageIcon, RotateCw, X } from "lucide-react"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@reg/shadcn/attachment/attachment"
import { Spinner } from "@reg/shadcn/spinner/spinner"

export default function AttachmentDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <AttachmentGroup className="flex-wrap">
        <Attachment>
          <AttachmentMedia>
            <FileText />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>informe-trimestral.pdf</AttachmentTitle>
            <AttachmentDescription>PDF · 2,4 MB</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction aria-label="Quitar adjunto">
              <X />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
        <Attachment state="uploading">
          <AttachmentMedia>
            <Spinner />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>portada-campaña.png</AttachmentTitle>
            <AttachmentDescription>Subiendo… 64 %</AttachmentDescription>
          </AttachmentContent>
        </Attachment>
        <Attachment state="error">
          <AttachmentMedia>
            <ImageIcon />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>foto-equipo.heic</AttachmentTitle>
            <AttachmentDescription>Formato no soportado</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction aria-label="Reintentar">
              <RotateCw />
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      </AttachmentGroup>
      <AttachmentGroup>
        {["Montaña", "Costa", "Ciudad"].map((label, i) => (
          <Attachment key={label} orientation="vertical" size="sm">
            <AttachmentMedia variant="image">
              <div
                className="aspect-square w-full"
                style={{
                  background: [
                    "linear-gradient(135deg,#0ea5e9,#6366f1)",
                    "linear-gradient(135deg,#f59e0b,#ec4899)",
                    "linear-gradient(135deg,#10b981,#0f766e)",
                  ][i],
                }}
              />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>{label}.jpg</AttachmentTitle>
              <AttachmentDescription>1,{i + 2} MB</AttachmentDescription>
            </AttachmentContent>
          </Attachment>
        ))}
      </AttachmentGroup>
    </div>
  )
}
