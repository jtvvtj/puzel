export interface FormReshadesTinyMonkey43Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormReshadesTinyMonkey43({ text = "Verify", className }: FormReshadesTinyMonkey43Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-reshades-tiny-monkey-43 " + className : "puzel-uiverse-form-reshades-tiny-monkey-43"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <div className="content">
          <p {...{ align: "center" }}>Enter your OTP Code</p>
          <div className="inp">
            <input maxLength={1} className="input" type="text" placeholder="" />
            {" "}
            <input maxLength={1} className="input" type="text" placeholder="" />
            {" "}
            <input maxLength={1} className="input" type="text" placeholder="" />
            {" "}
            <input maxLength={1} className="input" type="text" placeholder="" />
          </div>
          <button>{text}</button>
        </div>
      </form>
    </div>
  )
}
