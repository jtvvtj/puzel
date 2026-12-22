export interface NotificationTursynbekGentleKangaroo69Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationTursynbekGentleKangaroo69({ text = "LEVEL UP!", className }: NotificationTursynbekGentleKangaroo69Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-tursynbek-gentle-kangaroo-69 " + className : "puzel-uiverse-notification-tursynbek-gentle-kangaroo-69"}
      style={{ display: "contents" }}
    >
      <div className="level-up"><span className="text">{text}</span></div>
    </div>
  )
}
