export interface Stack3DivsInAStackProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Stack3DivsInAStack({ text = "1", className }: Stack3DivsInAStackProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="stack h-20 w-32">
        <div className="bg-primary text-primary-content grid place-content-center rounded-box">
          {text}
        </div>
        <div className="bg-accent text-accent-content grid place-content-center rounded-box">2</div>
        <div className="bg-secondary text-secondary-content grid place-content-center rounded-box">
          3
        </div>
      </div>
    </div>
  )
}
