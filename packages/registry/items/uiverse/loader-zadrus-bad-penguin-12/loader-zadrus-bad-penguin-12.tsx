export interface LoaderZadrusBadPenguin12Props {
  /** Clase CSS */
  className?: string
}

export function LoaderZadrusBadPenguin12({ className }: LoaderZadrusBadPenguin12Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-zadrus-bad-penguin-12 " + className : "puzel-uiverse-loader-zadrus-bad-penguin-12"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="loader" />
        <div className="loader" />
        <div className="loader" />
        <div className="loader" />
        <div className="loader" />
      </div>
    </div>
  )
}
