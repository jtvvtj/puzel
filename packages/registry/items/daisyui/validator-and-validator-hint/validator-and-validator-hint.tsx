export interface ValidatorAndValidatorHintProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ValidatorAndValidatorHint({ text = "Enter valid email address", className }: ValidatorAndValidatorHintProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input className="input validator" type="email" required placeholder="mail@site.com" />
      <div className="validator-hint">{text}</div>
    </div>
  )
}
