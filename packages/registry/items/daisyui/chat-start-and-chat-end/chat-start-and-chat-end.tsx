export interface ChatStartAndChatEndProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ChatStartAndChatEnd({ text = "You underestimate my power!", className }: ChatStartAndChatEndProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="chat chat-start">
        <div className="chat-bubble">It's over Anakin,<br />I have the high ground.</div>
      </div>
      <div className="chat chat-end"><div className="chat-bubble">{text}</div></div>
    </div>
  )
}
