export interface FormDavidtm96EmptySkunk88Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormDavidtm96EmptySkunk88({ text = "Send Message", className }: FormDavidtm96EmptySkunk88Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-davidtm96-empty-skunk-88 " + className : "puzel-uiverse-form-davidtm96-empty-skunk-88"}
      style={{ display: "contents" }}
    >
      <div className="form-card1">
        <div className="form-card2">
          <form onSubmit={(e) => e.preventDefault()} className="form">
            <p className="form-heading">Get In Touch</p>
            <div className="form-field">
              <input required placeholder="Name" className="input-field" type="text" />
            </div>
            <div className="form-field">
              <input required placeholder="Email" className="input-field" type="email" />
            </div>
            <div className="form-field">
              <input required placeholder="Subject" className="input-field" type="text" />
            </div>
            <div className="form-field">
              <textarea required placeholder="Message" cols={30} rows={3} className="input-field" />
            </div>
            <button className="sendMessage-btn">{text}</button>
          </form>
        </div>
      </div>
    </div>
  )
}
