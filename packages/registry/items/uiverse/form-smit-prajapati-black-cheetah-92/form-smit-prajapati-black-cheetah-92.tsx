export interface FormSmitPrajapatiBlackCheetah92Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormSmitPrajapatiBlackCheetah92({ text = "Get in touch", className }: FormSmitPrajapatiBlackCheetah92Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-smit-prajapati-black-cheetah-92 " + className : "puzel-uiverse-form-smit-prajapati-black-cheetah-92"}
      style={{ display: "contents" }}
    >
      <div className="form-container">
        <div className="form">
          <span className="heading">{text}</span>
          {" "}
          <input placeholder="Name" type="text" className="input" />
          {" "}
          <input placeholder="Email" id="mail" type="email" className="input" />
          {" "}
          <textarea
            placeholder="Say Hello"
            rows={10}
            cols={30}
            id="message"
            name="message"
            className="textarea"
          />
          <div className="button-container">
            <div className="send-button">Send</div>
            <div className="reset-button-container">
              <div id="reset-btn" className="reset-button">Reset</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
