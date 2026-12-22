export interface ValidatorBasicoProps {
  /** Clase CSS */
  className?: string
}

export function ValidatorBasico({ className }: ValidatorBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input className="input validator" type="email" required placeholder="mail@site.com" />
    </div>
  )
}
