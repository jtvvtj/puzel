export interface LoaderGalahhadColdYak10Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderGalahhadColdYak10({ text = "Synchronization", className }: LoaderGalahhadColdYak10Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-galahhad-cold-yak-10 " + className : "puzel-uiverse-loader-galahhad-cold-yak-10"}
      style={{ display: "contents" }}
    >
      <div className="ui-abstergo">
        <div className="abstergo-loader"><div /><div /><div /></div>
        <div className="ui-text">
          {text}
          <div className="ui-dot" />
          <div className="ui-dot" />
          <div className="ui-dot" />
        </div>
      </div>
    </div>
  )
}
