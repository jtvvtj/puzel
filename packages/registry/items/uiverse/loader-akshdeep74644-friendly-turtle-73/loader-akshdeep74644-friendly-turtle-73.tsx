export interface LoaderAkshdeep74644FriendlyTurtle73Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderAkshdeep74644FriendlyTurtle73({ text = "Loading.....", className }: LoaderAkshdeep74644FriendlyTurtle73Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-akshdeep74644-friendly-turtle-73 " + className : "puzel-uiverse-loader-akshdeep74644-friendly-turtle-73"}
      style={{ display: "contents" }}
    >
      <div className="loader"><div className="box-1" /><span>{text}</span></div>
    </div>
  )
}
