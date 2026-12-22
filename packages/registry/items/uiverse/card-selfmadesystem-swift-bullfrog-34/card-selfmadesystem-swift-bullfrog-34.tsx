export interface CardSelfmadesystemSwiftBullfrog34Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSelfmadesystemSwiftBullfrog34({ text = "I do human things such as exist, eat foot, and work.", className }: CardSelfmadesystemSwiftBullfrog34Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-selfmadesystem-swift-bullfrog-34 " + className : "puzel-uiverse-card-selfmadesystem-swift-bullfrog-34"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="bg uwu" />
        <div className="bg" />
        <div className="content">
          <div className="img">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z" />
            </svg>
          </div>
          <div className="h1">Johnathon<br />F. Stag</div>
          <div className="p">Professional human<p>{text}</p></div>
        </div>
      </div>
    </div>
  )
}
