export interface NotificationStealthwormWeakRattlesnake4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationStealthwormWeakRattlesnake4({ text = "CONGRATULATIONS !!!", className }: NotificationStealthwormWeakRattlesnake4Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-stealthworm-weak-rattlesnake-4 " + className : "puzel-uiverse-notification-stealthworm-weak-rattlesnake-4"}
      style={{ display: "contents" }}
    >
      <div className="notification">
        <div className="text"><strong>LEVEL UP !!!</strong> <strong>{text}</strong></div>
        <div className="crystal-border"><div className="crystal" /></div>
        <div className="progress-ring-m7" />
        <div className="progress-ring-m7-inner" />
        <svg height="100" width="100" className="progress-ring">
          <circle cy="50" cx="50" r="38" fill="transparent" strokeWidth="7" />
        </svg>
        {" "}
        <svg height="100" width="104" className="progress-ring-two">
          <circle cy="50" cx="50" r="45" fill="transparent" strokeWidth="13" />
        </svg>
        {" "}
        <svg height="100" width="100" className="progress-ring-two">
          <circle cy="50" cx="50" r="37" fill="transparent" strokeWidth="10" />
        </svg>
        <div className="wings" />
        <div className="shield">
          <div className="shield-up">
            <div className="shield-top-right"><div className="shield-top-right-inside" /></div>
            <div className="shield-top-left"><div className="shield-top-left-inside" /></div>
          </div>
          <div className="shield-down">
            <div className="shield-bottom-right"><div className="shield-bottom-right-inside" /></div>
            <div className="shield-bottom-left"><div className="shield-bottom-left-inside" /></div>
          </div>
        </div>
        <div className="line-center-border"><div className="line-center" /></div>
      </div>
    </div>
  )
}
