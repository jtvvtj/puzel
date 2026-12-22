export interface ButtonVapereneAfraidStingray79Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonVapereneAfraidStingray79({ text = "Send Message", className }: ButtonVapereneAfraidStingray79Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-vaperene-afraid-stingray-79 " + className : "puzel-uiverse-button-vaperene-afraid-stingray-79"}
      style={{ display: "contents" }}
    >
      <button className="send-message-button">
        <div className="send-message-content">
          <svg height="24" width="24" viewBox="0 0 23.19 19.89" xmlns="http://www.w3.org/2000/svg">
            <path d="M0,19.89l23.19-9.95L0,0v7.74l16.58,2.21L0,12.16v7.74Z" fill="#ccc" />
            <path d="M.42,19.53l22.36-9.59L.42.36v7.46l15.98,2.13L.42,12.08v7.46Z" fill="#fff" />
            <path d="M1.1,18.95l20.99-9L1.1.95v7l15,2L1.1,11.95v7Z" fill="#000" />
          </svg>
          {" "}
          <span>{text}</span>
        </div>
      </button>
    </div>
  )
}
