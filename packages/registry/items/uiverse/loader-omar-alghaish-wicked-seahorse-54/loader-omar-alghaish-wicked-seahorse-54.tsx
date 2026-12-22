export interface LoaderOmarAlghaishWickedSeahorse54Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderOmarAlghaishWickedSeahorse54({ text = "loading...", className }: LoaderOmarAlghaishWickedSeahorse54Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-omar-alghaish-wicked-seahorse-54 " + className : "puzel-uiverse-loader-omar-alghaish-wicked-seahorse-54"}
      style={{ display: "contents" }}
    >
      <div className="loader">{text}</div>
    </div>
  )
}
