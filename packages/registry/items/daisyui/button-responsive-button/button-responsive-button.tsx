export interface ButtonResponsiveButtonProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function ButtonResponsiveButton({ buttonText = "Responsive", className }: ButtonResponsiveButtonProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <button className="btn btn-xs sm:btn-sm md:btn-md lg:btn-lg xl:btn-xl">{buttonText}</button>
    </div>
  )
}
