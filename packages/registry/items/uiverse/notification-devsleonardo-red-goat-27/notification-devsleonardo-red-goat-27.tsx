export interface NotificationDevsleonardoRedGoat27Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationDevsleonardoRedGoat27({ text = "You reached level 10!", className }: NotificationDevsleonardoRedGoat27Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-devsleonardo-red-goat-27 " + className : "puzel-uiverse-notification-devsleonardo-red-goat-27"}
      style={{ display: "contents" }}
    >
      <div className="notification">
        <svg viewBox="0 0 100 100" className="trophy">
          <g>
            <path d="M10,50 L40,50 L30,10 L20,10 Z" />
            <path d="M60,50 L90,50 L80,10 L70,10 Z" />
            <path d="M20,10 L80,10 L70,30 L30,30 Z" />
            <path d="M30,30 L70,30 L60,50 L40,50 Z" />
            <path d="M25,75 L75,75 L85,90 L15,90 Z" />
            <path d="M40,50 L60,50 L55,70 L45,70 Z" />
          </g>
        </svg>
        <p>Congratulations!</p>
        <p>{text}</p>
      </div>
    </div>
  )
}
