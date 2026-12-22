export interface LoaderJeremyssocialCurvyWalrus79Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderJeremyssocialCurvyWalrus79({ text = "Initializing...", className }: LoaderJeremyssocialCurvyWalrus79Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-jeremyssocial-curvy-walrus-79 " + className : "puzel-uiverse-loader-jeremyssocial-curvy-walrus-79"}
      style={{ display: "contents" }}
    >
      <div className="hacker-loader">
        <div className="loader-text">
          <span data-text="Initializing..." className="text-glitch">{text}</span>
        </div>
        <div className="loader-bar"><div className="bar-fill" /><div className="bar-glitch" /></div>
        <div className="particles">
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
          <div className="particle" />
        </div>
      </div>
    </div>
  )
}
