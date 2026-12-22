export interface CheckboxVishnupprajapatWickedCatfish29Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxVishnupprajapatWickedCatfish29({ text = "Checkbox", className }: CheckboxVishnupprajapatWickedCatfish29Props) {
  return (
    <div
      className={className ? "puzel-uiverse-checkbox-vishnupprajapat-wicked-catfish-29 " + className : "puzel-uiverse-checkbox-vishnupprajapat-wicked-catfish-29"}
      style={{ display: "contents" }}
    >
      <div className="checkbox-wrapper-46">
        <input type="checkbox" id="cbx-46" className="inp-cbx" />
        {" "}
        <label htmlFor="cbx-46" className="cbx">
          <span>
            <svg viewBox="0 0 12 10" height="10px" width="12px">
              <polyline points="1.5 6 4.5 9 10.5 1" />
            </svg>
          </span>
          <span>{text}</span>
        </label>
      </div>
    </div>
  )
}
