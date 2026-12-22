export interface ChatWithHeaderAndFooterProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ChatWithHeaderAndFooter({ text = "You were the Chosen One!", className }: ChatWithHeaderAndFooterProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="chat chat-start">
        <div className="chat-header">
          Obi-Wan Kenobi{" "}
          <time className="text-xs opacity-50">2 hours ago</time>
        </div>
        <div className="chat-bubble">{text}</div>
        <div className="chat-footer opacity-50">Seen</div>
      </div>
      <div className="chat chat-start">
        <div className="chat-header">
          Obi-Wan Kenobi{" "}
          <time className="text-xs opacity-50">2 hour ago</time>
        </div>
        <div className="chat-bubble">I loved you.</div>
        <div className="chat-footer opacity-50">Delivered</div>
      </div>
    </div>
  )
}
