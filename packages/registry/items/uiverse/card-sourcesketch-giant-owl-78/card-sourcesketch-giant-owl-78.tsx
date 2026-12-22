export interface CardSourcesketchGiantOwl78Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSourcesketchGiantOwl78({ text = "Learn more", className }: CardSourcesketchGiantOwl78Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-sourcesketch-giant-owl-78 " + className : "puzel-uiverse-card-sourcesketch-giant-owl-78"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="title-1">Card 1</div>
        <div className="content">
          Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s.
        </div>
        <button className="btn">{text}</button>
        <div className="bar"><div className="emptybar" /><div className="filledbar" /></div>
      </div>
      <div className="card">
        <div className="title-1">Card 2</div>
        <div className="content">
          Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s.
        </div>
        <button className="btn">Learn more</button>
        <div className="bar"><div className="emptybar" /><div className="filledbar" /></div>
      </div>
    </div>
  )
}
