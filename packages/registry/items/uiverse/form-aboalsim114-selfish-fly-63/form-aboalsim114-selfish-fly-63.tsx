export interface FormAboalsim114SelfishFly63Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAboalsim114SelfishFly63({ text = "Submit", className }: FormAboalsim114SelfishFly63Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-aboalsim114-selfish-fly-63 " + className : "puzel-uiverse-form-aboalsim114-selfish-fly-63"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <input placeholder="Enter your name" className="input" type="text" />
        {" "}
        <input placeholder="Enter your email" className="input" type="text" />
        {" "}
        <input placeholder="*********" className="input" type="password" />
        {" "}
        <button>{text}</button>
      </form>
    </div>
  )
}
