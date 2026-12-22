export interface LoaderPradeepsaranbishnoiNeatSwan21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderPradeepsaranbishnoiNeatSwan21({ text = "Professional", className }: LoaderPradeepsaranbishnoiNeatSwan21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-pradeepsaranbishnoi-neat-swan-21 " + className : "puzel-uiverse-loader-pradeepsaranbishnoi-neat-swan-21"}
      style={{ display: "contents" }}
    >
      <div className="window">
        <div className="logo">
          <p className="top">Microsoft</p>
          <p className="mid">Windows<span>XP</span></p>
          <p className="bottom">{text}</p>
        </div>
        <div className="container">
          <div className="box" />
          <div className="box" />
          <div className="box" />
        </div>
      </div>
    </div>
  )
}
