export interface InputRorolandStaleBobcat33Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputRorolandStaleBobcat33({ text = "My nice input", className }: InputRorolandStaleBobcat33Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-roroland-stale-bobcat-33 " + className : "puzel-uiverse-input-roroland-stale-bobcat-33"}
      style={{ display: "contents" }}
    >
      <label htmlFor="myInput" className="label">
        <span className="label-title">{text}</span>
        {" "}
        <input id="myInput" className="input" name="text" placeholder="Type something..." type="text" />
      </label>
    </div>
  )
}
