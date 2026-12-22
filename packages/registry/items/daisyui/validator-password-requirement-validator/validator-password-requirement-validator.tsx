export interface ValidatorPasswordRequirementValidatorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ValidatorPasswordRequirementValidator({ text = "Must be more than 8 characters, including", className }: ValidatorPasswordRequirementValidatorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input
        type="password"
        className="input validator"
        required
        placeholder="Password"
        minLength={8}
        pattern="(?=.*\\d)(?=.*[a-z])(?=.*[A-Z]).{8,}"
        title="Must be more than 8 characters, including number, lowercase letter, uppercase letter"
      />
      <p className="validator-hint">
        {text}
        <br />
        At least one number
        <br />
        At least one lowercase letter
        <br />
        At least one uppercase letter
      </p>
    </div>
  )
}
