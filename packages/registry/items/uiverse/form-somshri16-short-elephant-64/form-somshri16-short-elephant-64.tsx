export interface FormSomshri16ShortElephant64Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormSomshri16ShortElephant64({ text = "submit", className }: FormSomshri16ShortElephant64Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-somshri16-short-elephant-64 " + className : "puzel-uiverse-form-somshri16-short-elephant-64"}
      style={{ display: "contents" }}
    >
      <form onSubmit={(e) => e.preventDefault()} className="form">
        <div className="flex">
          <label>
            <input required placeholder="" type="text" className="input" />
            {" "}
            <span>first name</span>
          </label>
          {" "}
          <label>
            <input required placeholder="" type="text" className="input" />
            {" "}
            <span>last name</span>
          </label>
        </div>
        <label>
          <input required placeholder="" type="email" className="input" />
          {" "}
          <span>email</span>
        </label>
        {" "}
        <label>
          <input required type="tel" placeholder="" className="input" />
          {" "}
          <span>contact number</span>
        </label>
        {" "}
        <label>
          <textarea required rows={3} placeholder="" className="input01" />
          {" "}
          <span>message</span>
        </label>
        {" "}
        <button className="fancy" {...{ href: "#" }}>
          <span className="top-key" />
          {" "}
          <span className="text">{text}</span>
          {" "}
          <span className="bottom-key-1" />
          {" "}
          <span className="bottom-key-2" />
        </button>
      </form>
    </div>
  )
}
