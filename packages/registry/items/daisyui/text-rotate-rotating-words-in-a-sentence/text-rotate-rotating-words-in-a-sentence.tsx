export interface TextRotateRotatingWordsInASentenceProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TextRotateRotatingWordsInASentence({ text = "Providing AI Agents for", className }: TextRotateRotatingWordsInASentenceProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <span>
        {text}
        {" "}
        <span className="text-rotate">
          <span>
            <span className="bg-teal-400 text-teal-800 px-2">Designers</span>
            {" "}
            <span className="bg-red-400 text-red-800 px-2">Developers</span>
            {" "}
            <span className="bg-blue-400 text-blue-800 px-2">Managers</span>
          </span>
        </span>
      </span>
    </div>
  )
}
