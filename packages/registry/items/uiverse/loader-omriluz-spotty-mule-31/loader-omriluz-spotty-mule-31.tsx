export interface LoaderOmriluzSpottyMule31Props {
  /** Clase CSS */
  className?: string
}

export function LoaderOmriluzSpottyMule31({ className }: LoaderOmriluzSpottyMule31Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-omriluz-spotty-mule-31 " + className : "puzel-uiverse-loader-omriluz-spotty-mule-31"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="loader"><span /></div>
        <div className="loader"><span /></div>
        <div className="loader"><i /></div>
        <div className="loader"><i /></div>
      </div>
    </div>
  )
}
