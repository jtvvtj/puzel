export interface LoaderFujitawaNeatDodo98Props {
  /** Clase CSS */
  className?: string
}

export function LoaderFujitawaNeatDodo98({ className }: LoaderFujitawaNeatDodo98Props) {
  return (
    <div
      className={className ? "tgh-uiverse-loader-fujitawa-neat-dodo-98 " + className : "tgh-uiverse-loader-fujitawa-neat-dodo-98"}
      style={{ display: "contents" }}
    >
      <div className="loader"><div className="blue" /></div>
    </div>
  )
}
