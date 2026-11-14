export interface SwitchAlexruixUnluckyPug99Props {
  /** Clase CSS */
  className?: string
}

export function SwitchAlexruixUnluckyPug99({ className }: SwitchAlexruixUnluckyPug99Props) {
  // From Uiverse.io by alexruix - Website: https://www.hyperui.dev/components/application-ui/toggles - Name: GlintonLiao - Tags: simple, material design, switch, theme-switch, toggle, toggle switch, grey
  return (
    <label
      className={className ? "relative h-8 w-12 cursor-pointer [-webkit-tap-highlight-color:_transparent] " + className : "relative h-8 w-12 cursor-pointer [-webkit-tap-highlight-color:_transparent]"}
      htmlFor="switch"
    >
      <input className="peer sr-only" id="switch" type="checkbox" />
      {" "}
      <span className="absolute inset-0 m-auto h-2 rounded-full bg-stone-400" />
      {" "}
      <span className="absolute inset-y-0 start-0 m-auto size-6 rounded-full bg-stone-600 transition-all peer-checked:start-6 peer-checked:[&_>_*]:scale-0">
        <span className="absolute inset-0 m-auto size-4 rounded-full bg-stone-300 transition" />
      </span>
    </label>
  )
}
