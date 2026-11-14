import ScrollRevealParagraph from "./scroll-reveal-paragraph";
// TODO: Fix this component
export default function ScrollRevealParagraphDemo() {
  const longParagraph = `Cada palabra aparece a medida que avanzas.
  El texto se revela con el desplazamiento para guiar
  la lectura y darle ritmo a la página. Úsalo en
  manifiestos, secciones de misión o cualquier párrafo
  que merezca toda la atención de quien lo lee.`;

  return (
    <div className="mt-44 w-full p-8">
      <ScrollRevealParagraph
        className="text-foreground"
        paragraph={longParagraph}
      />
    </div>
  );
}
