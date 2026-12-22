export interface ValidatorUrlInputRequirementValidatorProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ValidatorUrlInputRequirementValidator({ text = "Must be valid URL", className }: ValidatorUrlInputRequirementValidatorProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <input
        type="url"
        className="input validator"
        required
        placeholder="https://"
        defaultValue="https://"
        pattern="^(https?://)?([a-zA-Z0-9]([a-zA-Z0-9\-].*[a-zA-Z0-9])?\.)+[a-zA-Z].*$"
        title="Must be valid URL"
      />
      <p className="validator-hint">{text}</p>
    </div>
  )
}
