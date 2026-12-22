export interface CardAhmed150upCleverFly79Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardAhmed150upCleverFly79({ text = "Send", className }: CardAhmed150upCleverFly79Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-ahmed150up-clever-fly-79 " + className : "puzel-uiverse-card-ahmed150up-clever-fly-79"}
      style={{ display: "contents" }}
    >
      <div className="chat-card">
        <div className="chat-header"><div className="h2">ChatGPT</div></div>
        <div className="chat-body">
          <div className="message incoming"><p>Hello, how can I assist you today?</p></div>
          <div className="message outgoing"><p>I have a question about your services.</p></div>
          <div className="message incoming">
            <p>Sure, I'm here to help. What would you like to know?</p>
          </div>
        </div>
        <div className="chat-footer">
          <input placeholder="Type your message" type="text" />
          {" "}
          <button>{text}</button>
        </div>
      </div>
    </div>
  )
}
