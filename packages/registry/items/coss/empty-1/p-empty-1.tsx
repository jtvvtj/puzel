import { BookIcon, RouteIcon } from "lucide-react";
import { Button } from "@reg/coss/button/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@reg/coss/empty/empty";

export function Empty1({
  title = "No tienes reuniones próximas",
  description = "Crea una reunión para empezar a organizar tu semana.",
  primaryLabel = "Crear reunión",
  secondaryLabel = "Ver documentación",
}: {
  title?: string;
  description?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <RouteIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <div className="flex gap-2">
          <Button size="sm">{primaryLabel}</Button>
          <Button size="sm" variant="outline">
            <BookIcon />
            {secondaryLabel}
          </Button>
        </div>
      </EmptyContent>
    </Empty>
  );
}
