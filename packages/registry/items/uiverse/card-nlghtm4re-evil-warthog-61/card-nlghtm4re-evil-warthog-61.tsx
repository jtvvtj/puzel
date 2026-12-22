export interface CardNlghtm4reEvilWarthog61Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardNlghtm4reEvilWarthog61({ text = "Console Window", className }: CardNlghtm4reEvilWarthog61Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-nlghtm4re-evil-warthog-61 " + className : "puzel-uiverse-card-nlghtm4re-evil-warthog-61"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <div className="window">
          <div className="window-title">
            <p>{text}</p>
            <div className="window-buttons">
              <div className="window-button fullscreen" />
              <div className="window-button reduce" />
              <div className="window-button close" />
            </div>
          </div>
          <div className="console">
            <pre>
              <code>
                {"def main():\n  for i in range(100):\n    print(f\"Add to favorites {i}\")\n    if favorite = true:\n      Favorite()\n\ndef Favorite():\n  print(\"thanks\")\n\nmain()"}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}
