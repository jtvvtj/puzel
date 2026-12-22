export interface FormStefanr1901AncientCobra42Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormStefanr1901AncientCobra42({ text = "Submit", className }: FormStefanr1901AncientCobra42Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-stefanr1901-ancient-cobra-42 " + className : "puzel-uiverse-form-stefanr1901-ancient-cobra-42"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="colorful-form">
        <div className="form-group">
          <label className="form-label" htmlFor="name">Name:</label>
          {" "}
          <input required placeholder="Enter your name" className="form-input" type="text" />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="email">Email:</label>
          {" "}
          <input
            required
            placeholder="Enter your email"
            className="form-input"
            name="email"
            id="email"
            type="email"
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="message">Message:</label>
          {" "}
          <textarea
            required
            placeholder="Enter your message"
            className="form-input"
            name="message"
            id="message"
          />
        </div>
        <button className="form-button" type="submit">{text}</button>
      </form>
    </div>
  )
}
