export interface TimepickerSelectProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TimepickerSelect({ text = "Select time:", className }: TimepickerSelectProps) {
  return (
    <form className={className}>
      <label htmlFor="time" className="block mb-2 text-sm font-medium text-gray-900 dark:text-white">
        {text}
      </label>
      <div className="flex">
        <input
          type="time"
          id="time"
          className="shrink-0 rounded-none rounded-s-lg bg-gray-50 border text-gray-900 leading-none focus:ring-blue-500 focus:border-blue-500 block text-sm border-gray-300 p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
          min="09:00"
          max="18:00"
          defaultValue="00:00"
          required
        />
        {" "}
        <select
          id="timezones"
          name="timezone"
          className="bg-gray-50 border border-s-0 border-gray-300 text-gray-900 text-sm rounded-e-lg focus:ring-blue-500 focus:border-blue-500 block p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
          required
          defaultValue="America/New_York"
        >
          <option value="America/New_York">EST - GMT-5 (New York)</option>
          <option value="America/Los_Angeles">PST - GMT-8 (Los Angeles)</option>
          <option value="Europe/London">GMT - GMT+0 (London)</option>
          <option value="Europe/Paris">CET - GMT+1 (Paris)</option>
          <option value="Asia/Tokyo">JST - GMT+9 (Tokyo)</option>
          <option value="Australia/Sydney">AEDT - GMT+11 (Sydney)</option>
          <option value="Canada/Mountain">MST - GMT-7 (Canada)</option>
          <option value="Canada/Central">CST - GMT-6 (Canada)</option>
          <option value="Canada/Eastern">EST - GMT-5 (Canada)</option>
          <option value="Europe/Berlin">CET - GMT+1 (Berlin)</option>
          <option value="Asia/Dubai">GST - GMT+4 (Dubai)</option>
          <option value="Asia/Singapore">SGT - GMT+8 (Singapore)</option>
        </select>
      </div>
    </form>
  )
}
