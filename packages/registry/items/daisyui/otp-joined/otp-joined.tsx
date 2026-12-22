export interface OtpJoinedProps {
  /** Clase CSS */
  className?: string
}

export function OtpJoined({ className }: OtpJoinedProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="otp otp-joined">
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
