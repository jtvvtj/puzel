export interface CardKemboiDunSpottySquid30Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardKemboiDunSpottySquid30({ text = "johndoe@admin: ~", className }: CardKemboiDunSpottySquid30Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-kemboi-dun-spotty-squid-30 " + className : "puzel-uiverse-card-kemboi-dun-spotty-squid-30"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="terminal_toolbar">
          <div className="butt">
            <button className="btn btn-color" />
            {" "}
            <button className="btn" />
            {" "}
            <button className="btn" />
          </div>
          <p className="user">{text}</p>
          <div className="add_tab">+</div>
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
