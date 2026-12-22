export interface InputEscannordHotYak44Props {
  /** Clase CSS */
  className?: string
}

export function InputEscannordHotYak44({ className }: InputEscannordHotYak44Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-escannord-hot-yak-44 " + className : "puzel-uiverse-input-escannord-hot-yak-44"}
      style={{ display: "contents" }}
    >
      <div className="custom_input">
        <svg viewBox="0 0 16 16" className="svg_icon bi-search" xmlns="http://www.w3.org/2000/svg">
          <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z" />
        </svg>
        {" "}
        <input placeholder="Placeholder Text" type="text" className="input" />
      </div>
    </div>
  )
}
