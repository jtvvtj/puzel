export interface CardEduardoAmaroMacielWittyGecko70Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardEduardoAmaroMacielWittyGecko70({ text = "Lorem Ipsum is simply dummy text of the printing and typesetting industry.", className }: CardEduardoAmaroMacielWittyGecko70Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-eduardo-amaro-maciel-witty-gecko-70 " + className : "puzel-uiverse-card-eduardo-amaro-maciel-witty-gecko-70"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="card">
          <div className="face back">
            <div className="content">
              <span className="stars" />
              {" "}
              <b className="desc">Hello</b>
              <p className="desc">{text}</p>
            </div>
          </div>
          <div className="face front"><b>Hover</b></div>
        </div>
      </div>
    </div>
  )
}
