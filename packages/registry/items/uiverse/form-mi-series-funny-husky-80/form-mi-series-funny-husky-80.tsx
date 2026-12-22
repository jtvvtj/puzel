export interface FormMiSeriesFunnyHusky80Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormMiSeriesFunnyHusky80({ text = "Generate Password", className }: FormMiSeriesFunnyHusky80Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-mi-series-funny-husky-80 " + className : "puzel-uiverse-form-mi-series-funny-husky-80"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <p>Password Generator</p>
        <div className="wrapper">
          <div className="input-box"><input disabled type="text" /> <span>Copy</span></div>
          <div className="pass-settings">
            <label className="title">Password Settings</label>
            <ul className="options">
              <li className="option">
                <input defaultChecked id="lowercase" type="checkbox" />
                {" "}
                <label htmlFor="lowercase">Lowercase (a-z)</label>
              </li>
              <li className="option">
                <input id="uppercase" type="checkbox" />
                {" "}
                <label htmlFor="uppercase">Uppercase (A-Z)</label>
              </li>
              <li className="option">
                <input id="numbers" type="checkbox" />
                {" "}
                <label htmlFor="numbers">Numbers (0-9)</label>
              </li>
              <li className="option">
                <input id="symbols" type="checkbox" />
                {" "}
                <label htmlFor="symbols">Symbols (!-$^+)</label>
              </li>
              <li className="option">
                <input id="exc-duplicate" type="checkbox" />
                {" "}
                <label htmlFor="exc-duplicate">Exclude Duplicate</label>
              </li>
              <li className="option">
                <input id="spaces" type="checkbox" />
                {" "}
                <label htmlFor="spaces">Include Spaces</label>
              </li>
            </ul>
          </div>
          <button className="generate-btn">{text}</button>
        </div>
      </div>
    </div>
  )
}
