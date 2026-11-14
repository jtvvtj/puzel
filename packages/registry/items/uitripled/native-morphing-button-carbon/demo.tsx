import { Copy, Pencil, Share2, Trash2 } from "lucide-react";

import { NativeMorphingButton } from "@reg/uitripled/native-morphing-button-carbon/native-morphing-button-carbon";

const actions = [
  { label: "Editar", icon: <Pencil className="size-4" />, onClick: () => {} },
  { label: "Duplicar", icon: <Copy className="size-4" />, onClick: () => {} },
  { label: "Compartir", icon: <Share2 className="size-4" />, onClick: () => {} },
  { label: "Eliminar", icon: <Trash2 className="size-4" />, onClick: () => {} },
];

export default function NativeMorphingButtonDemo() {
  return (
    <div className="relative h-72 w-full max-w-md">
      <NativeMorphingButton actions={actions} position="bottom-right" fixed={false} />
    </div>
  );
}
