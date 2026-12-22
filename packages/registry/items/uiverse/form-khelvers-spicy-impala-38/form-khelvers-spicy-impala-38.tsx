export interface FormKhelversSpicyImpala38Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormKhelversSpicyImpala38({ text = "Submit", className }: FormKhelversSpicyImpala38Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-khelvers-spicy-impala-38 " + className : "puzel-uiverse-form-khelvers-spicy-impala-38"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <span id="login-lable">Login</span>
        {" "}
        <input className="input" type="text" placeholder="UserName" />
        {" "}
        <input className="input" type="text" placeholder="PassWord" minLength={8} maxLength={15} />
        {" "}
        <button id="btn">{text}</button>
      </form>
    </div>
  )
}
