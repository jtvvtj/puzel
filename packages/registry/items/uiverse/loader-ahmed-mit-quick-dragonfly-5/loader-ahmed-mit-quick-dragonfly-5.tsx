export interface LoaderAhmedMitQuickDragonfly5Props {
  /** Clase CSS */
  className?: string
}

export function LoaderAhmedMitQuickDragonfly5({ className }: LoaderAhmedMitQuickDragonfly5Props) {
  return (
    <div
      className={className ? "tgh-uiverse-loader-ahmed-mit-quick-dragonfly-5 " + className : "tgh-uiverse-loader-ahmed-mit-quick-dragonfly-5"}
      style={{ display: "contents" }}
    >
      <div className="spinner">
        <div />
        <div />
        <div />
        <div />
        <div />
        <div />
        <div />
        <div />
        <div />
        <div />
      </div>
    </div>
  )
}
