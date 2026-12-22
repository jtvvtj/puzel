export interface LoaderTheabiezaShortSwan12Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderTheabiezaShortSwan12({ text = "getting files ready...", className }: LoaderTheabiezaShortSwan12Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-theabieza-short-swan-12 " + className : "puzel-uiverse-loader-theabieza-short-swan-12"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="folder"><div className="top" /><div className="bottom" /></div>
        <div className="title">{text}</div>
      </div>
    </div>
  )
}
