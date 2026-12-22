export interface JoinRadioInputsWithBtnStyleProps {
  /** Clase CSS */
  className?: string
}

export function JoinRadioInputsWithBtnStyle({ className }: JoinRadioInputsWithBtnStyleProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join">
        <input className="join-item btn" type="radio" name="options" aria-label="Radio 1" />
        {" "}
        <input className="join-item btn" type="radio" name="options" aria-label="Radio 2" />
        {" "}
        <input className="join-item btn" type="radio" name="options" aria-label="Radio 3" />
      </div>
    </div>
  )
}
