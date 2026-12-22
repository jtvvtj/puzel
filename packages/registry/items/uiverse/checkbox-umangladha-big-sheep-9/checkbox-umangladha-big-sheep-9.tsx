export interface CheckboxUmangladhaBigSheep9Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxUmangladhaBigSheep9({ text = "To-do", className }: CheckboxUmangladhaBigSheep9Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-umangladha-big-sheep-9 " + className : "puzel-uiverse-checkbox-umangladha-big-sheep-9"}
      style={{ display: "contents" }}
    >
      <div className="checkbox-wrapper">
        <input style={{ display: "none" }} type="checkbox" id="cbx" className="inp-cbx" />
        {" "}
        <label htmlFor="cbx" className="cbx">
          <span>
            <svg viewBox="0 0 12 9" height="9px" width="12px"><polyline points="1 5 4 8 11 1" /></svg>
          </span>
          {" "}
          <span>{text}</span>
        </label>
      </div>
    </div>
  )
}
