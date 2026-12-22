export interface FormBoryanakrastevaAverageBear68Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormBoryanakrastevaAverageBear68({ text = "Submit", className }: FormBoryanakrastevaAverageBear68Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-boryanakrasteva-average-bear-68 " + className : "puzel-uiverse-form-boryanakrasteva-average-bear-68"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <label className="label">username</label>
        {" "}
        <input className="input" type="text" />
        {" "}
        <label className="label">password</label>
        {" "}
        <input className="input" type="text" />
        {" "}
        <button>{text}</button>
      </form>
    </div>
  )
}
