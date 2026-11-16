import { Button } from "@reg/shadcn/button/button";
import {
  ResponsiveModal,
  ResponsiveModalContent,
  ResponsiveModalDescription,
  ResponsiveModalFooter,
  ResponsiveModalHeader,
  ResponsiveModalTitle,
  ResponsiveModalTrigger,
} from "@reg/spectrumui/responsive-modal-dependencies/responsive-modal-dependencies";

export default function ResponsiveModalDemo() {
  return (
    <ResponsiveModal>
      <ResponsiveModalTrigger asChild>
        <Button variant="outline">Abrir modal</Button>
      </ResponsiveModalTrigger>
      <ResponsiveModalContent>
        <ResponsiveModalHeader>
          <ResponsiveModalTitle>Modal adaptable</ResponsiveModalTitle>
          <ResponsiveModalDescription>
            En escritorio se muestra centrado y en móvil aparece como hoja inferior.
          </ResponsiveModalDescription>
        </ResponsiveModalHeader>
        <ResponsiveModalFooter>
          <Button>Entendido</Button>
        </ResponsiveModalFooter>
      </ResponsiveModalContent>
    </ResponsiveModal>
  );
}
