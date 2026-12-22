export interface Card0xnihilismMoodyMoth91Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Card0xnihilismMoodyMoth91({ text = "Product Designer", className }: Card0xnihilismMoodyMoth91Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-0xnihilism-moody-moth-91 " + className : "puzel-uiverse-card-0xnihilism-moody-moth-91"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="content">
          <div className="name">Nihilist</div>
          <div className="handle">@0xNihilist</div>
          <div className="title"><span className="emoji">😊</span> Happy<br />{text}</div>
        </div>
        <div className="dots orange-dots" />
        <div className="dots pink-dots" />
      </div>
    </div>
  )
}
