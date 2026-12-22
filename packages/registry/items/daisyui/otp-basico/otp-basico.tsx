export interface OtpBasicoProps {
  /** Clase CSS */
  className?: string
}

export function OtpBasico({ className }: OtpBasicoProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="otp">
        <span />
        {" "}
        <span />
        {" "}
        <span />
        {" "}
        <span />
        {" "}
        <input
          type="text"
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={4}
          pattern="[0-9]{4}"
          required
        />
      </label>
    </div>
  )
}
