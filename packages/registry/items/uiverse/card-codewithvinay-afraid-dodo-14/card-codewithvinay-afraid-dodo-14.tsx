export interface CardCodewithvinayAfraidDodo14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardCodewithvinayAfraidDodo14({ text = "Hover me!", className }: CardCodewithvinayAfraidDodo14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-codewithvinay-afraid-dodo-14 " + className : "puzel-uiverse-card-codewithvinay-afraid-dodo-14"}
      style={{ display: "contents" }}
    >
      <div className="box"><span /><div className="content"><h2>{text}</h2></div></div>
    </div>
  )
}
