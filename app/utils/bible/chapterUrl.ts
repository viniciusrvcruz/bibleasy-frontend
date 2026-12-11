export type BuildChapterUrlOptions = {
  versionAbbreviation?: string
  defaultVersionAbbreviation?: string
  verse?: number
}

export function buildChapterUrl(
  book: string,
  chapter: number,
  options: BuildChapterUrlOptions = {},
): string {
  const version =
    options.versionAbbreviation ??
    options.defaultVersionAbbreviation ??
    ''
  const versionSuffix = version ? `.${version}` : ''

  const path = `/bible/${book}.${chapter}${versionSuffix}`
  const hash =
    options.verse !== undefined && options.verse > 1
      ? `#v${options.verse}`
      : ''

  return `${path}${hash}`
}

/** True on any reader page (`/bible` or `/bible/<book>.<chapter>…`), to mark the Bible nav item active. */
export function isBibleRoutePath(path: string): boolean {
  return path === '/bible' || path.startsWith('/bible/')
}
