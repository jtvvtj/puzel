export interface TabsBoxUsingRadioInputsProps {
  /** Clase CSS */
  className?: string
}

export function TabsBoxUsingRadioInputs({ className }: TabsBoxUsingRadioInputsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      {/* name of each tab group should be unique */}
      <div className="tabs tabs-box">
        <input type="radio" name="my_tabs_1" className="tab" aria-label="Tab 1" />
        {" "}
        <input type="radio" name="my_tabs_1" className="tab" aria-label="Tab 2" defaultChecked />
        {" "}
        <input type="radio" name="my_tabs_1" className="tab" aria-label="Tab 3" />
      </div>
    </div>
  )
}
