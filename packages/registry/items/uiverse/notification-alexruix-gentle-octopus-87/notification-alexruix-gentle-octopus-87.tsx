export interface NotificationAlexruixGentleOctopus87Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationAlexruixGentleOctopus87({ text = "level 15!", className }: NotificationAlexruixGentleOctopus87Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-alexruix-gentle-octopus-87 " + className : "puzel-uiverse-notification-alexruix-gentle-octopus-87"}
      style={{ display: "contents" }}
    >
      <div className="box-avatar">
        <div className="avatar">
          <svg className="avatar-icon" viewBox="0 0 17 15">
            <path d="M3 14s-1 0-1-1 1-4 6-4 6 3 6 4-1 1-1 1H3Zm5-6a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
          </svg>
        </div>
      </div>
      <div className="notification">
        <div className="notification-info">
          <p className="notification-text">
            <span className="highlight">Player</span>
            {" "}reached{" "}
            <b>{text}</b>
          </p>
        </div>
      </div>
    </div>
  )
}
