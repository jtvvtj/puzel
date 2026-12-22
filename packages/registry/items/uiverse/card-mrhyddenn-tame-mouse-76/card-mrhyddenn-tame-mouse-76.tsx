export interface CardMrhyddennTameMouse76Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardMrhyddennTameMouse76({ text = "johndoe@admin: ~", className }: CardMrhyddennTameMouse76Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-mrhyddenn-tame-mouse-76 " + className : "puzel-uiverse-card-mrhyddenn-tame-mouse-76"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="container_terminal" />
        <div className="terminal_toolbar">
          <div className="butt">
            <button className="btn btn-color" />
            {" "}
            <button className="btn" />
            {" "}
            <button className="btn" />
          </div>
          <p className="user">{text}</p>
        </div>
        <div className="terminal_body">
          <div className="terminal_promt">
            <span className="terminal_user">johndoe@admin:</span>
            {" "}
            <span className="terminal_location">~</span>
            {" "}
            <span className="terminal_bling">$</span>
            {" "}
            <span className="terminal_cursor" />
          </div>
        </div>
      </div>
    </div>
  )
}
