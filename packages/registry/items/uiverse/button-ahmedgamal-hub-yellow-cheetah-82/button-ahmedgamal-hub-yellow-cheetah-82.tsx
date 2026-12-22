export interface ButtonAhmedgamalHubYellowCheetah82Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonAhmedgamalHubYellowCheetah82({ text = "HOVER ME, THEN CLICK ME!", className }: ButtonAhmedgamalHubYellowCheetah82Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-ahmedgamal-hub-yellow-cheetah-82 " + className : "puzel-uiverse-button-ahmedgamal-hub-yellow-cheetah-82"}
      style={{ display: "contents" }}
    >
      <button className="glow-on-hover" type="button">{text}</button>
    </div>
  )
}
