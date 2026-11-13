import {
  Frame,
  FrameDescription,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@reg/coss/frame/frame";

export function Frame1({
  title = "Ajustes del proyecto",
  description = "Configura cómo se comporta tu espacio de trabajo",
  panelTitle = "Notificaciones",
  panelDescription = "Recibe un resumen diario con la actividad de tu equipo.",
  footer = "Última modificación hace 2 horas",
}: {
  title?: string;
  description?: string;
  panelTitle?: string;
  panelDescription?: string;
  footer?: string;
}) {
  return (
    <Frame className="w-full">
      <FrameHeader>
        <FrameTitle>{title}</FrameTitle>
        <FrameDescription>{description}</FrameDescription>
      </FrameHeader>
      <FramePanel>
        <h2 className="font-semibold text-sm">{panelTitle}</h2>
        <p className="text-muted-foreground text-sm">{panelDescription}</p>
      </FramePanel>
      <FrameFooter>
        <p className="text-muted-foreground text-sm">{footer}</p>
      </FrameFooter>
    </Frame>
  );
}
