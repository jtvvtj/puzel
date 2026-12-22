export interface MaskPentagonProps {
  /** Clase CSS */
  className?: string
}

export function MaskPentagon({ className }: MaskPentagonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <img
        className="mask mask-pentagon"
        alt="Pentagon CSS mask"
        src="https://img.daisyui.com/images/stock/photo-1567653418876-5bb0e566e1c2.webp"
      />
    </div>
  )
}
