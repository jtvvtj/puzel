export interface LoaderVkUiuxNeatGoat26Props {
  /** Clase CSS */
  className?: string
}

export function LoaderVkUiuxNeatGoat26({ className }: LoaderVkUiuxNeatGoat26Props) {
  return (
    <div
      className={className ? "tgh-uiverse-loader-vk-uiux-neat-goat-26 " + className : "tgh-uiverse-loader-vk-uiux-neat-goat-26"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="card__skeleton card__title" />
        <div className="card__skeleton card__description" />
      </div>
    </div>
  )
}
