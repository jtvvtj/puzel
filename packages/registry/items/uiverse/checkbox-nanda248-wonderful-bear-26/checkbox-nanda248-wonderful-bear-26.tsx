export interface CheckboxNanda248WonderfulBear26Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxNanda248WonderfulBear26({ text = "ENGINE", className }: CheckboxNanda248WonderfulBear26Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-nanda248-wonderful-bear-26 " + className : "puzel-uiverse-checkbox-nanda248-wonderful-bear-26"}
      style={{ display: "contents" }}
    >
      <label className="container">
        <input type="checkbox" defaultChecked />
        <div className="circle">
          <div className="led" />
          <span className="engine-text">{text}</span>
          {" "}
          <span className="start-text">START</span>
          {" "}
          <span className="stop-text">STOP</span>
        </div>
      </label>
    </div>
  )
}
