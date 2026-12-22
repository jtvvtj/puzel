export interface MaskHexagon2HorizontalHexagonProps {
  /** Clase CSS */
  className?: string
}

export function MaskHexagon2HorizontalHexagon({ className }: MaskHexagon2HorizontalHexagonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <img
        className="mask mask-hexagon-2"
        alt="Hexagon-2 CSS mask"
        src="https://img.daisyui.com/images/stock/photo-1567653418876-5bb0e566e1c2.webp"
      />
    </div>
  )
}
