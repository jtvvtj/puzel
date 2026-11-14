export interface InputEcheverriajesusSourQuail63Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function InputEcheverriajesusSourQuail63({ text = "Some Description", className }: InputEcheverriajesusSourQuail63Props) {
  return (
    <div className={className ? "flex justify-center items-center bg-white w-full h-full " + className : "flex justify-center items-center bg-white w-full h-full"}>
      <div>
        <label className="block text-gray-800 font-semibold text-sm" htmlFor="inputname">
          Input Name
        </label>
        <div className="mt-2">
          <input
            className="block w-56 rounded-md py-1.5 px-2 ring-1 ring-inset ring-gray-400 focus:text-gray-800"
            name="inputname"
            type="text"
          />
        </div>
        <label className="pt-1 block text-gray-500 text-sm">{text}</label>
      </div>
    </div>
  )
}
