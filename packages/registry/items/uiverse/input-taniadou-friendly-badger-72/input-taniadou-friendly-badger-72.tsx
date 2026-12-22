export interface InputTaniadouFriendlyBadger72Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputTaniadouFriendlyBadger72({ text = "Name", className }: InputTaniadouFriendlyBadger72Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-taniadou-friendly-badger-72 " + className : "puzel-uiverse-input-taniadou-friendly-badger-72"}
      style={{ display: "contents" }}
    >
      <div className="input-box">
        <input required type="text" className="input" />
        {" "}
        <label className="label text--flicking">{text}<sup>*</sup></label>
      </div>
    </div>
  )
}
