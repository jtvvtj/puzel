export interface RadioAboalsim114FatTermite40Props {
  /** Clase CSS */
  className?: string
}

export function RadioAboalsim114FatTermite40({ className }: RadioAboalsim114FatTermite40Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-aboalsim114-fat-termite-40 " + className : "puzel-uiverse-radio-aboalsim114-fat-termite-40"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="line" />
        <label className="label" htmlFor="alien">
          <input id="alien" type="radio" name="future-is-here" defaultChecked />
          <div className="button">
            <span className="shadow" />
            {" "}
            <span className="edge" />
            {" "}
            <span className="front text" />
          </div>
        </label>
        {" "}
        <label className="label" htmlFor="bear">
          <input id="bear" type="radio" name="future-is-here" />
          <div className="button">
            <span className="shadow" />
            {" "}
            <span className="edge" />
            {" "}
            <span className="front text" />
          </div>
        </label>
        {" "}
        <label className="label" htmlFor="mickey">
          <input id="mickey" type="radio" name="future-is-here" />
          <div className="button">
            <span className="shadow" />
            {" "}
            <span className="edge" />
            {" "}
            <span className="front text" />
          </div>
        </label>
      </div>
    </div>
  )
}
