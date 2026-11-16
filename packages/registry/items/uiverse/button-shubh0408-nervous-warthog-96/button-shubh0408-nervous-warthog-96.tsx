export interface ButtonShubh0408NervousWarthog96Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonShubh0408NervousWarthog96({ text = "𝝞", className }: ButtonShubh0408NervousWarthog96Props) {
  return (
    <label className={className ? "w-16 h-8 bg-black shadow-inner rounded-full flex justify-around items-center overflow-hidden outline outline-2 outline-offset-2 " + className : "w-16 h-8 bg-black shadow-inner rounded-full flex justify-around items-center overflow-hidden outline outline-2 outline-offset-2"}>
      <input className="peer hidden" type="checkbox" />
      <div className="w-6 h-6 flex justify-center items-center text-white bg-black border-[2px] duration-500 rounded-full peer-checked:translate-y-8" />
      <div className="w-6 h-6 flex justify-center items-center text-white duration-500 rounded-full -translate-y-8 peer-checked:translate-y-0 rotate-90">
        {text}
      </div>
    </label>
  )
}
