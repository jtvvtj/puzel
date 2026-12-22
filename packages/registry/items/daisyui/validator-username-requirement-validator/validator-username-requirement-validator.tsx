export interface ValidatorUsernameRequirementValidatorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ValidatorUsernameRequirementValidator({ text = "containing only letters, numbers or dash", className }: ValidatorUsernameRequirementValidatorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input
        type="text"
        className="input validator"
        required
        placeholder="Username"
        pattern="[A-Za-z][A-Za-z0-9\\-]*"
        minLength={3}
        maxLength={30}
        title="Only letters, numbers or dash"
      />
      <p className="validator-hint">Must be 3 to 30 characters<br />{text}</p>
    </div>
  )
}
