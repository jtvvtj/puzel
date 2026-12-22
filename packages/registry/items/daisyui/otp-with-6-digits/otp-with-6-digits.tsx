export interface OtpWith6DigitsProps {
  /** Clase CSS */
  className?: string
}

export function OtpWith6Digits({ className }: OtpWith6DigitsProps) {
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
        <span />
        {" "}
        <span />
        {" "}
        <input
          type="text"
          autoComplete="one-time-code"
          inputMode="numeric"
          maxLength={6}
          pattern="[0-9]{6}"
          required
        />
      </label>
    </div>
  )
}
