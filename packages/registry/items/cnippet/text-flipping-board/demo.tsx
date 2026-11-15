import { TextFlippingBoard } from "@reg/cnippet/text-flipping-board/text-flipping-board";

export default function TextFlippingBoardDemo() {
  return (
    <div className="p-6">
      <TextFlippingBoard text={["SALIDAS", "MADRID 10:45", "PUERTA B12"]} rows={3} cols={12} />
    </div>
  );
}
