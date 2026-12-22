export interface RadioShoh2008PopularOctopus59Props {
  /** Clase CSS */
  className?: string
}

export function RadioShoh2008PopularOctopus59({ className }: RadioShoh2008PopularOctopus59Props) {
  return (
    <div
      className={className ? "puzel-uiverse-radio-shoh2008-popular-octopus-59 " + className : "puzel-uiverse-radio-shoh2008-popular-octopus-59"}
      style={{ display: "contents" }}
    >
      <div className="radio">
        <input defaultChecked value="male" name="gender" id="male" type="radio" {...{ label: "Yes" }} />
        {" "}
        <input value="female" name="gender" id="female" type="radio" {...{ label: "No" }} />
        {" "}
        <input
          value="other"
          name="gender"
          id="other"
          type="radio"
          {...{ label: "I hate making decisions 🤷🏻‍♂️" }}
        />
      </div>
    </div>
  )
}
