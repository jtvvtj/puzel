export interface NotificationMijailvillegasSwiftFireant79Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationMijailvillegasSwiftFireant79({ text = "Reload or click ↓", className }: NotificationMijailvillegasSwiftFireant79Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-mijailvillegas-swift-fireant-79 " + className : "puzel-uiverse-notification-mijailvillegas-swift-fireant-79"}
      style={{ display: "contents" }}
    >
      <div className="level-up-content">
        <div className="level-up-content">
          <div className="level-up"><span className="leyend">Level Up!</span></div>
          <div className="progress-bar"><div className="progress" /></div>
          <span className="world">world 1-1</span>
          <div className="suggestion"><span>{text}</span></div>
        </div>
      </div>
    </div>
  )
}
