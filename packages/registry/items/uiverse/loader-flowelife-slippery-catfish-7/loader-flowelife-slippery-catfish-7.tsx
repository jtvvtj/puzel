export interface LoaderFlowelifeSlipperyCatfish7Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderFlowelifeSlipperyCatfish7({ text = "Loading...", className }: LoaderFlowelifeSlipperyCatfish7Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-flowelife-slippery-catfish-7 " + className : "puzel-uiverse-loader-flowelife-slippery-catfish-7"}
      style={{ display: "contents" }}
    >
      <div className="loader">{text}</div>
    </div>
  )
}
