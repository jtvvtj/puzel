export interface FormVishal2231179SharpPenguin54Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormVishal2231179SharpPenguin54({ text = "Submit", className }: FormVishal2231179SharpPenguin54Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-vishal2231179-sharp-penguin-54 " + className : "puzel-uiverse-form-vishal2231179-sharp-penguin-54"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <span className="heading">Sign In</span>
        {" "}
        <span className="Mail">E-Mail</span>
        {" "}
        <input placeholder="Enter E-Mail" type="text" className="input" />
        {" "}
        <span className="Password">Password</span>
        {" "}
        <input placeholder="Enter Password" type="text" className="input" />
        {" "}
        <span className="forgot"><a href="">forgot password?</a></span>
        {" "}
        <button>{text}</button>
      </form>
    </div>
  )
}
