export interface FormAadiumTallBear23Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAadiumTallBear23({ text = "Submit", className }: FormAadiumTallBear23Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-aadium-tall-bear-23 " + className : "puzel-uiverse-form-aadium-tall-bear-23"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <input className="input" type="text" placeholder="Name" />
        {" "}
        <input className="input" type="text" placeholder="E-Mail I.D." />
        {" "}
        <textarea className="textarea" placeholder="Enter message" />
        <center><button className="button">{text}</button></center>
      </form>
    </div>
  )
}
