function regionDisplayNames() {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" })
  } catch {
    return null
  }
}

const intlNames = regionDisplayNames()

/** The English name of an ISO country code from the browser (Intl), or undefined when it does not know it. */
export function intlCountryName(code: string) {
  try {
    return intlNames?.of(code)
  } catch {
    return undefined
  }
}
