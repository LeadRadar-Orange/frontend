/** Open or close one settings editor while keeping the selected service and other URL state. */
export function editorSearchParam(
  key: "new" | "q" | "suggest" | "rule",
  value: string | null
) {
  return (current: URLSearchParams) => {
    const next = new URLSearchParams(current)
    if (value) next.set(key, value)
    else next.delete(key)
    return next
  }
}
