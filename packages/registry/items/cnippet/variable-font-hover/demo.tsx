import { VariableFontHover } from "@reg/cnippet/variable-font-hover/variable-font-hover";

export default function VariableFontHoverDemo() {
  return (
    <div className="p-8">
      <VariableFontHover
        className="cursor-pointer text-4xl"
        label="Pasa el cursor"
        fromFontVariationSettings="'wght' 300"
        toFontVariationSettings="'wght' 900"
      />
    </div>
  );
}
