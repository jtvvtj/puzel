export interface MaskSquircleProps {
  /** Clase CSS */
  className?: string
}

export function MaskSquircle({ className }: MaskSquircleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <img
        className="mask mask-squircle"
        alt="Squircle CSS mask"
        src="https://img.daisyui.com/images/stock/photo-1567653418876-5bb0e566e1c2.webp"
      />
    </div>
  )
}
