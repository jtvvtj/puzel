export interface InputVinodjangid07HotWarthog7Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputVinodjangid07HotWarthog7({ text = "Username", className }: InputVinodjangid07HotWarthog7Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-vinodjangid07-hot-warthog-7 " + className : "puzel-uiverse-input-vinodjangid07-hot-warthog-7"}
      style={{ display: "contents" }}
    >
      <div className="inputContainer">
        <input required id="inputField" placeholder="Username" type="text" />
        {" "}
        <label className="usernameLabel" htmlFor="inputField">{text}</label>
        {" "}
        <svg viewBox="0 0 448 512" className="userIcon">
          <path d="M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512H418.3c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304H178.3z" />
        </svg>
      </div>
    </div>
  )
}
