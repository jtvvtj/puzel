export interface ButtonSanthoshsjDevSlimyLionfish25Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSanthoshsjDevSlimyLionfish25({ text = "Battery", className }: ButtonSanthoshsjDevSlimyLionfish25Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-santhoshsj-dev-slimy-lionfish-25 " + className : "puzel-uiverse-button-santhoshsj-dev-slimy-lionfish-25"}
      style={{ display: "contents" }}
    >
      <div className="container">
        <button className="button">
          <div className="plate" />
          <div className="plate" />
          <div className="plate" />
          <div className="plate" />
          <div className="plate" />
          <div className="button__wrapper"><span className="button__text">{text}</span></div>
          <div className="button__box">
            <div className="inner inner__top" />
            <div className="inner inner__front" />
            <div className="inner inner__bottom" />
            <div className="inner inner__back" />
            <div className="inner inner__left" />
            <div className="inner inner__right" />
          </div>
        </button>
      </div>
    </div>
  )
}
