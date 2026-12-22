export interface CardElijahgummerKindPig24Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardElijahgummerKindPig24({ text = "v2.7", className }: CardElijahgummerKindPig24Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-elijahgummer-kind-pig-24 " + className : "puzel-uiverse-card-elijahgummer-kind-pig-24"}
      style={{ display: "contents" }}
    >
      <div className="badge" {...{ href: "#" }}>{text} <span /></div>
    </div>
  )
}
