export interface SwitchHoshikawamakiCowardlyCougar86Props {
  /** Clase CSS */
  className?: string
}

export function SwitchHoshikawamakiCowardlyCougar86({ className }: SwitchHoshikawamakiCowardlyCougar86Props) {
  return (
    <label
      htmlFor="nav_bar_icon"
      className={className ? "w-9 h-10 cursor-pointer flex flex-col items-center justify-center space-y-1.5 " + className : "w-9 h-10 cursor-pointer flex flex-col items-center justify-center space-y-1.5"}
    >
      <input id="nav_bar_icon" type="checkbox" className="hidden peer" />
      <div className="w-2/3 h-1.5 bg-purple-400 rounded-lg transition-all duration-300 origin-right peer-checked:w-full peer-checked:rotate-[-30deg] peer-checked:translate-y-[-5px]" />
      <div className="w-full h-1.5 bg-purple-400 rounded-lg transition-all duration-300 origin-center peer-checked:rotate-90 peer-checked:translate-x-4" />
      <div className="w-2/3 h-1.5 bg-purple-400 rounded-lg transition-all duration-300 origin-right peer-checked:w-full peer-checked:rotate-[30deg] peer-checked:translate-y-[5px]" />
    </label>
  )
}
