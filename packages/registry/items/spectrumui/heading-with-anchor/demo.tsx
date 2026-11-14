import { H1, H2, H3, P } from "@reg/spectrumui/heading-with-anchor/heading-with-anchor";

export default function HeadingWithAnchorDemo() {
  return (
    <div className="flex max-w-lg flex-col gap-2">
      <H1 anchor="introduccion">Introducción</H1>
      <H2 anchor="instalacion" anchorVisibility="hover">Instalación</H2>
      <H3 anchor="configuracion" anchorAlignment="spaced">Configuración</H3>
      <P>Pasa el cursor sobre un título y haz clic en el ancla para copiar su enlace.</P>
    </div>
  );
}
