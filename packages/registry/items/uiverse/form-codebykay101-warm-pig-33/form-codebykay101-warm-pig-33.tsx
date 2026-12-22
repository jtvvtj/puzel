export interface FormCodebykay101WarmPig33Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormCodebykay101WarmPig33({ text = "Send message →", className }: FormCodebykay101WarmPig33Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-codebykay101-warm-pig-33 " + className : "puzel-uiverse-form-codebykay101-warm-pig-33"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <form onSubmit={(e) => e.preventDefault()} className="form">
          <div className="descr">Contact us</div>
          <div className="input">
            <input required autoComplete="off" type="text" />
            {" "}
            <label htmlFor="name">Name</label>
          </div>
          <div className="input">
            <input required autoComplete="off" name="email" type="text" />
            {" "}
            <label htmlFor="email">E-mail</label>
          </div>
          <div className="input">
            <textarea required cols={30} rows={1} id="message" />
            {" "}
            <label htmlFor="message">Message</label>
          </div>
          <button>{text}</button>
        </form>
      </div>
    </div>
  )
}
