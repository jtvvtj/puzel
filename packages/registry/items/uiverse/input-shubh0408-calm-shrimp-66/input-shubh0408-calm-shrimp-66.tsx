export interface InputShubh0408CalmShrimp66Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputShubh0408CalmShrimp66({ text = "Enter detail", className }: InputShubh0408CalmShrimp66Props) {
  return (
    <div className={className ? "flex flex-col-reverse " + className : "flex flex-col-reverse"}>
      <input
        placeholder="Enter detail"
        className="peer outline-none border pl-2 py-1 duration-500 border-black focus:border-dashed relative placeholder:duration-500 placeholder:absolute focus:placeholder:pt-10 focus:rounded-md"
        type="text"
      />
      {" "}
      <span className="pl-2 duration-500 opacity-0 peer-focus:opacity-100 -translate-y-5 peer-focus:translate-y-0">
        {text}
      </span>
    </div>
  )
}
