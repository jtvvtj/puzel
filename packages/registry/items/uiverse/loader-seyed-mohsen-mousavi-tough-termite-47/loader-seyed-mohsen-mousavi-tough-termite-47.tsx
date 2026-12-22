export interface LoaderSeyedMohsenMousaviToughTermite47Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderSeyedMohsenMousaviToughTermite47({ text = "Loading ...", className }: LoaderSeyedMohsenMousaviToughTermite47Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-seyed-mohsen-mousavi-tough-termite-47 " + className : "puzel-uiverse-loader-seyed-mohsen-mousavi-tough-termite-47"}
      style={{ display: "contents" }}
    >
      <button className="loader__btn"><div className="loader" />{text}</button>
    </div>
  )
}
