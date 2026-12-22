export interface FormReshadesPinkBobcat64Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormReshadesPinkBobcat64({ text = "Verify", className }: FormReshadesPinkBobcat64Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-reshades-pink-bobcat-64 " + className : "puzel-uiverse-form-reshades-pink-bobcat-64"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <div className="content">
          <p {...{ align: "center" }}>OTP Verification</p>
          <div className="inp">
            <input placeholder="" type="text" className="input" maxLength={1} />
            {" "}
            <input placeholder="" type="text" className="input" maxLength={1} />
            {" "}
            <input placeholder="" type="text" className="input" maxLength={1} />
            {" "}
            <input placeholder="" type="text" className="input" maxLength={1} />
          </div>
          <button>{text}</button>
          {" "}
          <svg className="svg" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
            <path
              fill="#4073ff"
              d="M56.8,-23.9C61.7,-3.2,45.7,18.8,26.5,31.7C7.2,44.6,-15.2,48.2,-35.5,36.5C-55.8,24.7,-73.9,-2.6,-67.6,-25.2C-61.3,-47.7,-30.6,-65.6,-2.4,-64.8C25.9,-64.1,51.8,-44.7,56.8,-23.9Z"
              transform="translate(100 100)"
              className="path"
            />
          </svg>
        </div>
      </form>
    </div>
  )
}
