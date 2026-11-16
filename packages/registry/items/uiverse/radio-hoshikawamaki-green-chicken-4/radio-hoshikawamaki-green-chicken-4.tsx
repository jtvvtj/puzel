export interface RadioHoshikawamakiGreenChicken4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioHoshikawamakiGreenChicken4({ text = "React", className }: RadioHoshikawamakiGreenChicken4Props) {
  return (
    <div className={className ? "flex space-x-2 border-[3px] border-purple-400 rounded-xl select-none " + className : "flex space-x-2 border-[3px] border-purple-400 rounded-xl select-none"}>
      <label className="radio flex flex-grow items-center justify-center rounded-lg p-1 cursor-pointer">
        <input type="radio" name="radio" value="html" className="peer hidden" defaultChecked />
        {" "}
        <span className="tracking-widest peer-checked:bg-gradient-to-r peer-checked:from-[blueviolet] peer-checked:to-[violet] peer-checked:text-white text-gray-700 p-2 rounded-lg transition duration-150 ease-in-out">
          HTML
        </span>
      </label>
      {" "}
      <label className="radio flex flex-grow items-center justify-center rounded-lg p-1 cursor-pointer">
        <input type="radio" name="radio" value="react" className="peer hidden" />
        {" "}
        <span className="tracking-widest peer-checked:bg-gradient-to-r peer-checked:from-[blueviolet] peer-checked:to-[violet] peer-checked:text-white text-gray-700 p-2 rounded-lg transition duration-150 ease-in-out">
          {text}
        </span>
      </label>
      {" "}
      <label className="radio flex flex-grow items-center justify-center rounded-lg p-1 cursor-pointer">
        <input type="radio" name="radio" value="vue" className="peer hidden" />
        {" "}
        <span className="tracking-widest peer-checked:bg-gradient-to-r peer-checked:from-[blueviolet] peer-checked:to-[violet] peer-checked:text-white text-gray-700 p-2 rounded-lg transition duration-150 ease-in-out">
          Vue
        </span>
      </label>
    </div>
  )
}
