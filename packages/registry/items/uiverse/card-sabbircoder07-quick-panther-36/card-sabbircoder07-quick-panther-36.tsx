export interface CardSabbircoder07QuickPanther36Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardSabbircoder07QuickPanther36({ text = "Continue", className }: CardSabbircoder07QuickPanther36Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-sabbircoder07-quick-panther-36 " + className : "puzel-uiverse-card-sabbircoder07-quick-panther-36"}
      style={{ display: "contents" }}
    >
      <div className="results-summary-container">
        <div className="confetti">
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
          <div className="confetti-piece" />
        </div>
        <div className="results-summary-container__result">
          <div className="heading-tertiary">Your Result</div>
          <div className="result-box">
            <div className="heading-primary">78</div>
            <p className="result">of 100</p>
          </div>
          <div className="result-text-box">
            <div className="heading-secondary">excellent</div>
            <p className="paragraph">
              You scored higher than 65% of the people who have taken these tests.
            </p>
          </div>
          <div className="summary__cta"><button className="btn btn__continue">{text}</button></div>
        </div>
      </div>
    </div>
  )
}
