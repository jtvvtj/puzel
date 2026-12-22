export interface CardBastiennnnWickedDog68Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardBastiennnnWickedDog68({ text = "style.css", className }: CardBastiennnnWickedDog68Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-bastiennnn-wicked-dog-68 " + className : "puzel-uiverse-card-bastiennnn-wicked-dog-68"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <div className="header">
          <div className="top">
            <div className="circle"><span className="red circle2" /></div>
            <div className="circle"><span className="yellow circle2" /></div>
            <div className="circle"><span className="green circle2" /></div>
            <div className="title"><p id="title2">{text}</p></div>
          </div>
        </div>
        <div className="code-container">
          <textarea
            className="area"
            id="code"
            name="code"
            readOnly
            defaultValue={".card {\n  width: 300px;\n  height: 400px;\n  margin: 0 auto;\n  background-color: #24233b;\n  border-radius: 8px;\n  z-index: 1;\n  box-shadow: 0px 10px 10px rgb(73, 70, 92);\n  transition: 0.5s;\n}\n\n.card:hover {\n  transform: translateY(-7px);\n  box-shadow: 0px 10px 10px black;\n}\n\n.top {\n  display: flex;\n  align-items: center;\n  padding-left: 10px;\n}"}
          />
        </div>
      </div>
    </div>
  )
}
