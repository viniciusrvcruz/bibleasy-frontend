// Safari may still be reading the file well after the click, so the URL can't be released right away.
export const BLOB_URL_LIFETIME_MS = 40_000

export type VerseImagePrimaryAction = 'share' | 'copy'

export type ShareImageResult = 'shared' | 'cancelled' | 'failed'

type ClipboardItemConstructor = typeof ClipboardItem & { supports?: (type: string) => boolean }

type ShareNavigator = Pick<Navigator, 'share'>

type DetectNavigator = Partial<Pick<Navigator, 'canShare' | 'clipboard'>>

type DetectEnvironment = {
  navigator?: DetectNavigator
  ClipboardItem?: ClipboardItemConstructor
}

type ClipboardNavigator = Pick<Navigator, 'clipboard'>

export function detectPrimaryImageAction(
  { navigator: nav, ClipboardItem: clipboardItem }: DetectEnvironment = {
    navigator: globalThis.navigator,
    ClipboardItem: globalThis.ClipboardItem,
  }
): VerseImagePrimaryAction | null {
  if (!nav) return null

  if (canShareImageFile(nav)) return 'share'

  if (clipboardItem && typeof nav.clipboard?.write === 'function') {
    const supportsPng = clipboardItem.supports?.('image/png') ?? true

    if (supportsPng) return 'copy'
  }

  return null
}

function canShareImageFile(nav: DetectNavigator): boolean {
  if (typeof nav.canShare !== 'function') return false

  try {
    return nav.canShare({ files: [new File([''], 'image.png', { type: 'image/png' })] })
  } catch {
    return false
  }
}

export async function fetchImageBlob(url: string): Promise<Blob> {
  const response = await fetch(url, { mode: 'cors' })

  if (!response.ok) {
    throw new Error(`Image request failed with status ${response.status}`)
  }

  return response.blob()
}

/** The clipboard only takes PNG and the provider serves JPG: same pixels, another format. */
export async function toPngBlob(blob: Blob): Promise<Blob> {
  if (blob.type === 'image/png') return blob

  const bitmap = await createImageBitmap(blob)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height

  const context = canvas.getContext('2d')

  if (!context) {
    bitmap.close()
    throw new Error('Canvas 2D context is unavailable')
  }

  context.drawImage(bitmap, 0, 0)
  bitmap.close()

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      png => (png ? resolve(png) : reject(new Error('PNG encoding failed'))),
      'image/png'
    )
  })
}

export function verseImageFileName(reference: string, position: number, type: string): string {
  const slug = reference
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  const extension = type === 'image/png' ? 'png' : 'jpg'

  return `${slug || 'imagem'}-${position}.${extension}`
}

export async function shareImage(
  blob: Promise<Blob>,
  { reference, position }: { reference: string, position: number },
  nav: ShareNavigator = navigator
): Promise<ShareImageResult> {
  try {
    const image = await blob
    const type = image.type || 'image/jpeg'
    const file = new File([image], verseImageFileName(reference, position, type), { type })

    await nav.share({ files: [file], title: reference })

    return 'shared'
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed'
  }
}

export async function copyImage(
  blob: Promise<Blob>,
  nav: ClipboardNavigator = navigator,
  Item: typeof ClipboardItem = ClipboardItem
): Promise<boolean> {
  try {
    // Safari only allows the write within the click, so the item gets a promise instead of awaiting the download.
    await nav.clipboard.write([new Item({ 'image/png': blob.then(toPngBlob) })])

    return true
  } catch {
    return false
  }
}

/** `<a download>` is ignored for another origin, so the file is saved from a local blob URL. */
export async function downloadImage(
  blob: Promise<Blob>,
  { reference, position }: { reference: string, position: number }
): Promise<boolean> {
  try {
    const image = await blob
    const url = URL.createObjectURL(image)
    const link = document.createElement('a')
    link.href = url
    link.download = verseImageFileName(reference, position, image.type)
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), BLOB_URL_LIFETIME_MS)

    return true
  } catch {
    return false
  }
}

export function createImageBlobCache(load: (url: string) => Promise<Blob> = fetchImageBlob) {
  const cache = new Map<string, Promise<Blob>>()

  const get = (url: string): Promise<Blob> => {
    const cached = cache.get(url)

    if (cached) return cached

    const request = load(url)
    request.catch(() => cache.delete(url))
    cache.set(url, request)

    return request
  }

  const clear = () => {
    cache.clear()
  }

  return {
    get,
    clear,
  }
}
