export interface InputLiDehengTinyChicken50Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputLiDehengTinyChicken50({ text = "RGBA", className }: InputLiDehengTinyChicken50Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-li-deheng-tiny-chicken-50 " + className : "puzel-uiverse-input-li-deheng-tiny-chicken-50"}
      style={{ display: "contents" }}
    >
      <div className="info-panels">
        <div className="input-color-group-one">
          <input
            className="input-color"
            autoComplete="on"
            name="text"
            type="text"
            required
            placeholder="255, 255, 255, 0.5"
          />
          {" "}
          <label className="color-label">{text}</label>
          {" "}
          <button className="btn-copy">
            <svg
              className="svgs"
              id="icon-btn-copy"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
            >
              <path d="M15.98,13.96h-4.74c-.13,0-.24-.11-.24-.24V7.07c0-.13,.11-.24,.24-.24h4.74c.13,0,.24,.11,.24,.24v6.64c0,.13-.11,.24-.24,.24Zm-6.77-7.72V14.55c0,.66,.53,1.19,1.19,1.19h6.41c.66,0,1.19-.53,1.19-1.19V6.24c0-.66-.53-1.19-1.19-1.19h-6.41c-.66,0-1.19,.53-1.19,1.19Z" />
              <path d="M15.68,18.95H7.19c-.66,0-1.19-.53-1.19-1.19V7.37c0-.49,.4-.89,.89-.89s.89,.4,.89,.89v9.57c0,.13,.1,.23,.23,.23h7.67c.49,0,.89,.4,.89,.89s-.4,.89-.89,.89Z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
