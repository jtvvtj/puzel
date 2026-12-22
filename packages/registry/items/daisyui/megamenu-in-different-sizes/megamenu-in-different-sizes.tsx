export interface MegamenuInDifferentSizesProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function MegamenuInDifferentSizes({ buttonText = "One", className }: MegamenuInDifferentSizesProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="megamenu megamenu-xs p-2 border border-base-300">
        <span className="megamenu-active" />
        {" "}
        <button popoverTarget="f1">{buttonText}</button>
        <div id="f1" popover=""><div className="p-4">Content for the first item</div></div>
        <button popoverTarget="f2">Two</button>
        <div id="f2" popover=""><div className="p-4">Content for the second item</div></div>
        <button popoverTarget="f3">Three</button>
        <div id="f3" popover=""><div className="p-4">Content for the third item</div></div>
      </div>
      <div className="megamenu megamenu-sm p-2 border border-base-300">
        <span className="megamenu-active" />
        {" "}
        <button popoverTarget="g1">One</button>
        <div id="g1" popover=""><div className="p-4">Content for the first item</div></div>
        <button popoverTarget="g2">Two</button>
        <div id="g2" popover=""><div className="p-4">Content for the second item</div></div>
        <button popoverTarget="g3">Three</button>
        <div id="g3" popover=""><div className="p-4">Content for the third item</div></div>
      </div>
      <div className="megamenu megamenu-md p-2 border border-base-300">
        <span className="megamenu-active" />
        {" "}
        <button popoverTarget="h1">One</button>
        <div id="h1" popover=""><div className="p-4">Content for the first item</div></div>
        <button popoverTarget="h2">Two</button>
        <div id="h2" popover=""><div className="p-4">Content for the second item</div></div>
        <button popoverTarget="h3">Three</button>
        <div id="h3" popover=""><div className="p-4">Content for the third item</div></div>
      </div>
      <div className="megamenu megamenu-lg p-2 border border-base-300">
        <span className="megamenu-active" />
        {" "}
        <button popoverTarget="i1">One</button>
        <div id="i1" popover=""><div className="p-4">Content for the first item</div></div>
        <button popoverTarget="i2">Two</button>
        <div id="i2" popover=""><div className="p-4">Content for the second item</div></div>
        <button popoverTarget="i3">Three</button>
        <div id="i3" popover=""><div className="p-4">Content for the third item</div></div>
      </div>
      <div className="megamenu megamenu-xl p-2 border border-base-300">
        <span className="megamenu-active" />
        {" "}
        <button popoverTarget="j1">One</button>
        <div id="j1" popover=""><div className="p-4">Content for the first item</div></div>
        <button popoverTarget="j2">Two</button>
        <div id="j2" popover=""><div className="p-4">Content for the second item</div></div>
        <button popoverTarget="j3">Three</button>
        <div id="j3" popover=""><div className="p-4">Content for the third item</div></div>
      </div>
    </div>
  )
}
