export interface ValidatorPhoneNumberRequirementValidatorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ValidatorPhoneNumberRequirementValidator({ text = "Must be 10 digits", className }: ValidatorPhoneNumberRequirementValidatorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input
        type="tel"
        className="input validator tabular-nums"
        required
        placeholder="Phone"
        pattern="[0-9]*"
        minLength={10}
        maxLength={10}
        title="Must be 10 digits"
      />
      <p className="validator-hint">{text}</p>
    </div>
  )
}
