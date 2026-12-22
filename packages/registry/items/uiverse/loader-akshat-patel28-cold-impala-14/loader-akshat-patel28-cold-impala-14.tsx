export interface LoaderAkshatPatel28ColdImpala14Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderAkshatPatel28ColdImpala14({ text = "Loading...", className }: LoaderAkshatPatel28ColdImpala14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-akshat-patel28-cold-impala-14 " + className : "puzel-uiverse-loader-akshat-patel28-cold-impala-14"}
      style={{ display: "contents" }}
    >
      <div className="loader"><span className="loader-text">{text}</span></div>
    </div>
  )
}
