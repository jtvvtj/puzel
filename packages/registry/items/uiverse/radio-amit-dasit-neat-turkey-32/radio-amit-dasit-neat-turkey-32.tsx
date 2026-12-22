export interface RadioAmitDasitNeatTurkey32Props {
  /** Clase CSS */
  className?: string
}

export function RadioAmitDasitNeatTurkey32({ className }: RadioAmitDasitNeatTurkey32Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-amit-dasit-neat-turkey-32 " + className : "puzel-uiverse-radio-amit-dasit-neat-turkey-32"}
      style={{ display: "contents" }}
    >
      <div className="radio-input">
        <label className="label">
          <input type="radio" name="radio" defaultChecked />
          {" "}
          <span className="check" />
        </label>
        {" "}
        <label className="label"><input type="radio" name="radio" /> <span className="check" /></label>
        {" "}
        <label className="label"><input type="radio" name="radio" /> <span className="check" /></label>
      </div>
    </div>
  )
}
