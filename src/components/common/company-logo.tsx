import { useState } from "react"
import { cn } from "cn"

const LEGAL_SUFFIXES = new Set([
  "a/s",
  "ag",
  "sa",
  "s.a.",
  "n.v.",
  "nv",
  "gmbh",
  "group",
  "ltd",
  "plc",
  "inc",
  "se",
  "s.p.a.",
  "spa",
  "oy",
  "ab",
  "asa",
  "b.v.",
  "bv",
  "llc",
  "srl",
  "s.r.l.",
  "sas",
  "kg",
  "co",
])

function companyInitials(name: string) {
  const words = name
    .split(/\s+/)
    .filter((word) => word && !LEGAL_SUFFIXES.has(word.toLowerCase()))
  const [first = name, second] = words
  if (/^[A-Z0-9&]{2,4}$/.test(first)) return first
  return (second ? first[0] + second[0] : first.slice(0, 2)).toUpperCase()
}

// The initials tile when the company has no logo (or it fails to load): a stable colour per domain from the
// design's logo palette.
function paletteIndex(key: string) {
  let hash = 0
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return (hash % 11) + 1
}

// A favicon narrower than this turns into a blur on the tile; the initials read better.
const MIN_LOGO_WIDTH_PX = 24

export function CompanyLogo({
  name,
  domain,
  logoUrl,
  size = "md",
  className,
}: {
  name: string
  domain: string
  logoUrl?: string | null
  size?: "md" | "lg"
  className?: string
}) {
  // Both keyed by URL: a row reused for another company starts over instead of keeping the old state.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl
  const loaded = showImage && loadedUrl === logoUrl
  const tile =
    size === "md"
      ? "size-8 rounded-sm text-xs font-bold"
      : "size-14 rounded-lg text-base font-extrabold"

  return (
    <span
      aria-hidden="true"
      style={
        loaded
          ? undefined
          : { background: `var(--logo-${paletteIndex(domain || name)})` }
      }
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden text-white",
        tile,
        loaded && "border border-subtle bg-white",
        className
      )}
    >
      {loaded ? null : companyInitials(name)}
      {showImage && logoUrl ? (
        <img
          src={logoUrl}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onLoad={(event) => {
            const width = event.currentTarget.naturalWidth
            // SVGs without intrinsic size report 0: keep them
            const tooSmall = width > 0 && width < MIN_LOGO_WIDTH_PX
            if (tooSmall) setFailedUrl(logoUrl)
            else setLoadedUrl(logoUrl)
          }}
          onError={() => setFailedUrl(logoUrl)}
          className={cn(
            "absolute inset-0 size-full object-contain",
            size === "md" ? "p-1" : "p-2",
            loaded ? "opacity-100" : "opacity-0"
          )}
        />
      ) : null}
    </span>
  )
}
