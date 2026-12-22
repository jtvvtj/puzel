export interface FormAdmin12121ShyGecko42Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAdmin12121ShyGecko42({ text = "Create project", className }: FormAdmin12121ShyGecko42Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-admin12121-shy-gecko-42 " + className : "puzel-uiverse-form-admin12121-shy-gecko-42"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="modal">
          <div className="modal__header">
            <span className="modal__title">New project</span>
            <button className="button button--icon">
              <svg width="24" viewBox="0 0 24 24" height="24" xmlns="http://www.w3.org/2000/svg">
                <path fill="none" d="M0 0h24v24H0V0z" />
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" />
              </svg>
            </button>
          </div>
          <div className="modal__body">
            <div className="input">
              <label className="input__label">Project title</label>
              {" "}
              <input className="input__field" type="text" />
              <p className="input__description">The title must contain a maximum of 32 characters</p>
            </div>
            <div className="input">
              <label className="input__label">Description</label>
              {" "}
              <textarea className="input__field input__field--textarea" />
              <p className="input__description">
                Give your project a good description so everyone know what's it for
              </p>
            </div>
          </div>
          <div className="modal__footer">
            <button className="button button--primary">{text}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
