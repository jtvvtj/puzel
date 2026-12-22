export interface TooltipWithTooltipContentProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function TooltipWithTooltipContent({ buttonText = "Hover me", className }: TooltipWithTooltipContentProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="tooltip">
        <div className="tooltip-content">
          <div className="animate-bounce text-orange-400 -rotate-10 text-2xl font-black">Wow!</div>
        </div>
        <button className="btn">{buttonText}</button>
      </div>
    </div>
  )
}
