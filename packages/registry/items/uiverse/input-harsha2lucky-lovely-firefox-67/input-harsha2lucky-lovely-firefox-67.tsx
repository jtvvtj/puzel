export interface InputHarsha2luckyLovelyFirefox67Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputHarsha2luckyLovelyFirefox67({ text = "Search", className }: InputHarsha2luckyLovelyFirefox67Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-harsha2lucky-lovely-firefox-67 " + className : "puzel-uiverse-input-harsha2lucky-lovely-firefox-67"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="search">{text}</label>
        {" "}
        <input required pattern=".*\S.*" type="search" className="input" id="search" />
        {" "}
        <span className="caret" />
      </form>
    </div>
  )
}
