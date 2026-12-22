export interface FormYaya12085SmartSeahorse4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormYaya12085SmartSeahorse4({ text = "Verify", className }: FormYaya12085SmartSeahorse4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-yaya12085-smart-seahorse-4 " + className : "puzel-uiverse-form-yaya12085-smart-seahorse-4"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <span className="close">X</span>
        <div className="info">
          <span className="title">OTP Verification</span>
          <p className="description">Please enter the code we have sent you.</p>
        </div>
        <div className="inputs">
          <input placeholder="" type="tel" maxLength={1} />
          {" "}
          <input placeholder="" type="tel" maxLength={1} />
          {" "}
          <input placeholder="" type="tel" maxLength={1} />
          {" "}
          <input placeholder="" type="tel" maxLength={1} />
        </div>
        <a className="validate" href="#">{text}</a>
        <p className="resend">You don't receive the code ?<a className="resend-action">resend</a></p>
      </form>
    </div>
  )
}
