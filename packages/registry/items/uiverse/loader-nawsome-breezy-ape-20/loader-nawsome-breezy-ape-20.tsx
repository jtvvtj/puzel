export interface LoaderNawsomeBreezyApe20Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderNawsomeBreezyApe20({ text = "Loading…", className }: LoaderNawsomeBreezyApe20Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-nawsome-breezy-ape-20 " + className : "puzel-uiverse-loader-nawsome-breezy-ape-20"}
      style={{ display: "contents" }}
    >
      <div className="pl">
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__dot" />
        <div className="pl__text">{text}</div>
      </div>
    </div>
  )
}
