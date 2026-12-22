export interface OtpWithDifferentSizesProps {
  /** Clase CSS */
  className?: string
}

export function OtpWithDifferentSizes({ className }: OtpWithDifferentSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <label className="otp otp-xs">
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
      <label className="otp otp-sm">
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
      <label className="otp otp-md">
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
      <label className="otp otp-lg">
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
      <label className="otp otp-xl">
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
