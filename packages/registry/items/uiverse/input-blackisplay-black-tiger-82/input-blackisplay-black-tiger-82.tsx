export interface InputBlackisplayBlackTiger82Props {
  /** Clase CSS */
  className?: string
}

export function InputBlackisplayBlackTiger82({ className }: InputBlackisplayBlackTiger82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-blackisplay-black-tiger-82 " + className : "puzel-uiverse-input-blackisplay-black-tiger-82"}
      style={{ display: "contents" }}
    >
      <div id="dateDiv">
        <input type="text" id="dateInput" className="dateInput" placeholder={"Date:       MMYYYY"} />
      </div>
    </div>
  )
}
