export interface ButtonMiniKhamasinoCowardlyParrot21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonMiniKhamasinoCowardlyParrot21({ text = "Send message", className }: ButtonMiniKhamasinoCowardlyParrot21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-mini-khamasino-cowardly-parrot-21 " + className : "puzel-uiverse-button-mini-khamasino-cowardly-parrot-21"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="ellipse">
          <span className="icon">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512">
              <path d="M429.6 92.1c4.9-11.9 2.1-25.6-7-34.7s-22.8-11.9-34.7-7l-352 144c-14.2 5.8-22.2 20.8-19.3 35.8s16.1 25.8 31.4 25.8H224V432c0 15.3 10.8 28.4 25.8 31.4s30-5.1 35.8-19.3l144-352z" />
            </svg>
          </span>
          {" "}
          <span className="text1">{text}</span>
          {" "}
          <span className="text2">Send</span>
        </div>
      </button>
    </div>
  )
}
