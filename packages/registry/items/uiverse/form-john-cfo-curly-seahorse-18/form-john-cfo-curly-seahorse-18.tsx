export interface FormJohnCfoCurlySeahorse18Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormJohnCfoCurlySeahorse18({ text = "Verify", className }: FormJohnCfoCurlySeahorse18Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-john-cfo-curly-seahorse-18 " + className : "puzel-uiverse-form-john-cfo-curly-seahorse-18"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <span className="close">X</span>
        <div className="info">
          <span className="title">Two-Factor Verification</span>
          <p className="description">
            Enter the two-factor authentication code provided by the authenticator app
          </p>
        </div>
        <div className="input-fields">
          <input placeholder="" type="tel" maxLength={1} />
          {" "}
          <input placeholder="" type="tel" maxLength={1} />
          {" "}
          <input placeholder="" type="tel" maxLength={1} />
          {" "}
          <input placeholder="" type="tel" maxLength={1} />
        </div>
        <div className="action-btns">
          <a className="verify" href="#">{text}</a>
          {" "}
          <a className="clear" href="#">Clear</a>
        </div>
      </form>
    </div>
  )
}
