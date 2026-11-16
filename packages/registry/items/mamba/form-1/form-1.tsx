export interface Form1Props {
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Form1({ description = "Lorem ipsum dolor sit, amet consectetur adipisicing elit. Adipisci fuga autem eum!", buttonText = "Change", className }: Form1Props) {
  return (
    <section className={className ? "p-6 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50 " + className : "p-6 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50"}>
      <form className="container flex flex-col mx-auto space-y-12" {...{ action: "" }}>
        <fieldset className="grid grid-cols-4 gap-6 p-6 rounded-md shadow-xs bg-gray-50 dark:bg-gray-900">
          <div className="space-y-2 col-span-full lg:col-span-1">
            <p className="font-medium">Personal Inormation</p>
            <p className="text-xs">{description}</p>
          </div>
          <div className="grid grid-cols-6 gap-4 col-span-full lg:col-span-3">
            <div className="col-span-full sm:col-span-3">
              <label className="text-sm" htmlFor="firstname">First name</label>
              {" "}
              <input
                id="firstname"
                type="text"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder="First name"
              />
            </div>
            <div className="col-span-full sm:col-span-3">
              <label className="text-sm" htmlFor="lastname">Last name</label>
              {" "}
              <input
                id="lastname"
                type="text"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder="Last name"
              />
            </div>
            <div className="col-span-full sm:col-span-3">
              <label className="text-sm" htmlFor="email">Email</label>
              {" "}
              <input
                id="email"
                type="email"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder="Email"
              />
            </div>
            <div className="col-span-full">
              <label className="text-sm" htmlFor="address">Address</label>
              {" "}
              <input
                id="address"
                type="text"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder=""
              />
            </div>
            <div className="col-span-full sm:col-span-2">
              <label className="text-sm" htmlFor="city">City</label>
              {" "}
              <input
                id="city"
                type="text"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder=""
              />
            </div>
            <div className="col-span-full sm:col-span-2">
              <label className="text-sm" htmlFor="state">State / Province</label>
              {" "}
              <input
                id="state"
                type="text"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder=""
              />
            </div>
            <div className="col-span-full sm:col-span-2">
              <label className="text-sm" htmlFor="zip">ZIP / Postal</label>
              {" "}
              <input
                id="zip"
                type="text"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder=""
              />
            </div>
          </div>
        </fieldset>
        <fieldset className="grid grid-cols-4 gap-6 p-6 rounded-md shadow-xs bg-gray-50 dark:bg-gray-900">
          <div className="space-y-2 col-span-full lg:col-span-1">
            <p className="font-medium">Profile</p>
            <p className="text-xs">Adipisci fuga autem eum!</p>
          </div>
          <div className="grid grid-cols-6 gap-4 col-span-full lg:col-span-3">
            <div className="col-span-full sm:col-span-3">
              <label className="text-sm" htmlFor="username">Username</label>
              {" "}
              <input
                id="username"
                type="text"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder="Username"
              />
            </div>
            <div className="col-span-full sm:col-span-3">
              <label className="text-sm" htmlFor="website">Website</label>
              {" "}
              <input
                id="website"
                type="text"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder="https://"
              />
            </div>
            <div className="col-span-full">
              <label className="text-sm" htmlFor="bio">Bio</label>
              {" "}
              <textarea
                id="bio"
                className="w-full rounded-md focus:ring-3 text-custom-dark focus:ring-violet-600/75 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder=""
              />
            </div>
            <div className="col-span-full">
              <label className="text-sm" htmlFor="bio">Photo</label>
              <div className="flex items-center space-x-2">
                <img
                  src="https://picsum.photos/seed/mamba49/30/30"
                  alt=""
                  className="w-10 h-10 bg-gray-500 rounded-full bg-gray-300 dark:bg-gray-700"
                />
                {" "}
                <button
                  type="button"
                  className="px-4 py-2 border rounded-md border-gray-800 dark:border-gray-100"
                >
                  {buttonText}
                </button>
              </div>
            </div>
          </div>
        </fieldset>
      </form>
    </section>
  )
}
