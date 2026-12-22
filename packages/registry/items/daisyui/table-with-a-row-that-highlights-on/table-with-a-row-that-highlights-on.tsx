export interface TableWithARowThatHighlightsOnProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TableWithARowThatHighlightsOn({ text = "Quality Control Specialist", className }: TableWithARowThatHighlightsOnProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="overflow-x-auto">
        <table className="table">
          {/* head */}
          <thead><tr><th /><th>Name</th><th>Job</th><th>Favorite Color</th></tr></thead>
          <tbody>
            {/* row 1 */}
            <tr><th>1</th><td>Cy Ganderton</td><td>{text}</td><td>Blue</td></tr>
            {/* row 2 */}
            <tr className="hover:bg-base-300">
              <th>2</th>
              <td>Hart Hagerty</td>
              <td>Desktop Support Technician</td>
              <td>Purple</td>
            </tr>
            {/* row 3 */}
            <tr><th>3</th><td>Brice Swyre</td><td>Tax Accountant</td><td>Red</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
