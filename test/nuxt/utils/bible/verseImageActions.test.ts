import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  BLOB_URL_LIFETIME_MS,
  copyImage,
  createImageBlobCache,
  detectPrimaryImageAction,
  downloadImage,
  fetchImageBlob,
  shareImage,
  toPngBlob,
  verseImageFileName,
} from '~/utils/bible/verseImageActions'

const jpeg = () => new Blob(['jpeg'], { type: 'image/jpeg' })
const png = () => new Blob(['png'], { type: 'image/png' })

class FakeClipboardItem {
  constructor(public readonly items: Record<string, Promise<Blob>>) {}
}

const clipboardItem = (supports?: (type: string) => boolean) =>
  Object.assign(FakeClipboardItem, { supports }) as unknown as typeof ClipboardItem

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('detectPrimaryImageAction', () => {
  const clipboard = { write: vi.fn() } as unknown as Clipboard

  it('prefers sharing when the device can share an image file', () => {
    const canShare = vi.fn(() => true)

    expect(detectPrimaryImageAction({ navigator: { canShare, clipboard }, ClipboardItem: clipboardItem() })).toBe('share')

    const [data] = canShare.mock.calls[0] as unknown as [ShareData]
    expect(data.files?.[0]?.type).toBe('image/png')
  })

  it('falls back to copying when sharing files is not supported', () => {
    expect(detectPrimaryImageAction({ navigator: { canShare: () => false, clipboard }, ClipboardItem: clipboardItem() })).toBe('copy')
  })

  it('falls back to copying when there is no Web Share', () => {
    expect(detectPrimaryImageAction({ navigator: { clipboard }, ClipboardItem: clipboardItem() })).toBe('copy')
  })

  it('falls back to copying when canShare throws', () => {
    const canShare = () => { throw new TypeError('Unsupported') }

    expect(detectPrimaryImageAction({ navigator: { canShare, clipboard }, ClipboardItem: clipboardItem() })).toBe('copy')
  })

  it('copies when the clipboard declares PNG support', () => {
    expect(detectPrimaryImageAction({ navigator: { clipboard }, ClipboardItem: clipboardItem(type => type === 'image/png') })).toBe('copy')
  })

  it('has no main action when the clipboard does not take PNG', () => {
    expect(detectPrimaryImageAction({ navigator: { clipboard }, ClipboardItem: clipboardItem(() => false) })).toBeNull()
  })

  it('has no main action without ClipboardItem', () => {
    expect(detectPrimaryImageAction({ navigator: { clipboard }, ClipboardItem: undefined })).toBeNull()
  })

  it('has no main action without clipboard.write', () => {
    expect(detectPrimaryImageAction({ navigator: { clipboard: {} as Clipboard }, ClipboardItem: clipboardItem() })).toBeNull()
  })

  it('has no main action without a navigator', () => {
    expect(detectPrimaryImageAction({ navigator: undefined, ClipboardItem: clipboardItem() })).toBeNull()
  })
})

describe('fetchImageBlob', () => {
  it('downloads the image as a blob with a CORS request', async () => {
    const fetch = vi.fn(async () => new Response('jpeg', { headers: { 'Content-Type': 'image/jpeg' } }))
    vi.stubGlobal('fetch', fetch)

    const blob = await fetchImageBlob('https://cdn.example.com/1.jpg?size=full')

    expect(fetch).toHaveBeenCalledWith('https://cdn.example.com/1.jpg?size=full', { mode: 'cors' })
    expect(await blob.text()).toBe('jpeg')
  })

  it('rejects when the server answers with an error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 404 })))

    await expect(fetchImageBlob('https://cdn.example.com/missing.jpg')).rejects.toThrow('404')
  })
})

describe('toPngBlob', () => {
  function stubCanvas(context: Partial<CanvasRenderingContext2D> | null, output: Blob | null) {
    const bitmap = { width: 1280, height: 720, close: vi.fn() }
    const createImageBitmap = vi.fn(async () => bitmap)
    vi.stubGlobal('createImageBitmap', createImageBitmap)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D)
    const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => callback(output))

    return { bitmap, createImageBitmap, toBlob }
  }

  it('returns a PNG as it is', async () => {
    const createImageBitmap = vi.fn()
    vi.stubGlobal('createImageBitmap', createImageBitmap)
    const image = png()

    await expect(toPngBlob(image)).resolves.toBe(image)
    expect(createImageBitmap).not.toHaveBeenCalled()
  })

  it('redraws a JPG at its own size and encodes it as PNG', async () => {
    const drawImage = vi.fn()
    const output = png()
    const { bitmap, toBlob } = stubCanvas({ drawImage }, output)

    await expect(toPngBlob(jpeg())).resolves.toBe(output)

    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0)
    const canvas = toBlob.mock.contexts[0] as HTMLCanvasElement
    expect([canvas.width, canvas.height]).toEqual([1280, 720])
    expect(toBlob.mock.calls[0]![1]).toBe('image/png')
    expect(bitmap.close).toHaveBeenCalledOnce()
  })

  it('rejects when the canvas has no 2D context', async () => {
    const { bitmap } = stubCanvas(null, png())

    await expect(toPngBlob(jpeg())).rejects.toThrow('Canvas 2D context')
    expect(bitmap.close).toHaveBeenCalledOnce()
  })

  it('rejects when the PNG encoding fails', async () => {
    stubCanvas({ drawImage: vi.fn() }, null)

    await expect(toPngBlob(jpeg())).rejects.toThrow('PNG encoding failed')
  })
})

describe('verseImageFileName', () => {
  it('names the file after the reference, without accents, with its position', () => {
    expect(verseImageFileName('Lamentações 3:22-23 · ARA', 2, 'image/jpeg')).toBe('lamentacoes-3-22-23-ara-2.jpg')
  })

  it('uses the png extension for PNG files', () => {
    expect(verseImageFileName('Salmos 23:1', 1, 'image/png')).toBe('salmos-23-1-1.png')
  })

  it('falls back to a generic name when the reference has no letters or digits', () => {
    expect(verseImageFileName(' · ', 1, 'image/jpeg')).toBe('imagem-1.jpg')
  })
})

describe('shareImage', () => {
  const options = { reference: 'Salmos 23:1-3 · ARA', position: 2 }

  it('shares the image file with the reference as title', async () => {
    const share = vi.fn(async () => {})

    await expect(shareImage(Promise.resolve(jpeg()), options, { share })).resolves.toBe('shared')

    const [data] = share.mock.calls[0] as unknown as [ShareData]
    expect(data.title).toBe('Salmos 23:1-3 · ARA')
    expect(data.files?.[0]?.name).toBe('salmos-23-1-3-ara-2.jpg')
    expect(data.files?.[0]?.type).toBe('image/jpeg')
  })

  it('reports a share the person dismissed as cancelled, not as a failure', async () => {
    const share = vi.fn(async () => { throw new DOMException('Share canceled', 'AbortError') })

    await expect(shareImage(Promise.resolve(jpeg()), options, { share })).resolves.toBe('cancelled')
  })

  it('reports other share errors as failures', async () => {
    const share = vi.fn(async () => { throw new DOMException('Not allowed', 'NotAllowedError') })

    await expect(shareImage(Promise.resolve(jpeg()), options, { share })).resolves.toBe('failed')
  })

  it('reports a failed download as a failure without opening the share sheet', async () => {
    const share = vi.fn()

    await expect(shareImage(Promise.reject(new Error('offline')), options, { share })).resolves.toBe('failed')
    expect(share).not.toHaveBeenCalled()
  })
})

describe('copyImage', () => {
  it('writes the image to the clipboard as PNG', async () => {
    const write = vi.fn(async () => {})
    const image = png()

    await expect(copyImage(Promise.resolve(image), { clipboard: { write } as unknown as Clipboard }, FakeClipboardItem as unknown as typeof ClipboardItem)).resolves.toBe(true)

    const [[item]] = write.mock.calls[0] as unknown as [[FakeClipboardItem]]
    expect(Object.keys(item.items)).toEqual(['image/png'])
    await expect(item.items['image/png']).resolves.toBe(image)
  })

  it('writes to the clipboard before the download finishes, within the click', () => {
    const write = vi.fn(async () => {})

    void copyImage(new Promise(() => {}), { clipboard: { write } as unknown as Clipboard }, FakeClipboardItem as unknown as typeof ClipboardItem)

    expect(write).toHaveBeenCalledOnce()
  })

  it('returns false when the clipboard refuses the write', async () => {
    const write = vi.fn(async () => { throw new DOMException('Denied', 'NotAllowedError') })

    await expect(copyImage(Promise.resolve(png()), { clipboard: { write } as unknown as Clipboard }, FakeClipboardItem as unknown as typeof ClipboardItem)).resolves.toBe(false)
  })
})

describe('downloadImage', () => {
  it('saves the image through a local URL and releases it afterwards', async () => {
    vi.useFakeTimers()
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:local-image')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.href).toBe('blob:local-image')
      expect(this.download).toBe('salmos-23-1-1.jpg')
      expect(this.isConnected).toBe(true)
    })
    const image = jpeg()

    await expect(downloadImage(Promise.resolve(image), { reference: 'Salmos 23:1', position: 1 })).resolves.toBe(true)

    expect(createObjectURL).toHaveBeenCalledWith(image)
    expect(click).toHaveBeenCalledOnce()
    expect(document.querySelector('a')).toBeNull()

    vi.advanceTimersByTime(BLOB_URL_LIFETIME_MS - 1)
    expect(revokeObjectURL).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:local-image')
  })

  it('returns false without creating a URL when the download fails', async () => {
    const createObjectURL = vi.spyOn(URL, 'createObjectURL')

    await expect(downloadImage(Promise.reject(new Error('offline')), { reference: 'Salmos 23:1', position: 1 })).resolves.toBe(false)
    expect(createObjectURL).not.toHaveBeenCalled()
  })
})

describe('createImageBlobCache', () => {
  it('downloads each URL once', async () => {
    const load = vi.fn(async () => jpeg())
    const cache = createImageBlobCache(load)

    const first = cache.get('https://cdn.example.com/1.jpg')
    const second = cache.get('https://cdn.example.com/1.jpg')

    expect(second).toBe(first)
    expect(load).toHaveBeenCalledOnce()
  })

  it('downloads again after a failure', async () => {
    const image = jpeg()
    const load = vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(image)
    const cache = createImageBlobCache(load)

    await expect(cache.get('https://cdn.example.com/1.jpg')).rejects.toThrow('offline')
    await expect(cache.get('https://cdn.example.com/1.jpg')).resolves.toBe(image)

    expect(load).toHaveBeenCalledTimes(2)
  })

  it('downloads again after being cleared', () => {
    const load = vi.fn(async () => jpeg())
    const cache = createImageBlobCache(load)

    cache.get('https://cdn.example.com/1.jpg')
    cache.clear()
    cache.get('https://cdn.example.com/1.jpg')

    expect(load).toHaveBeenCalledTimes(2)
  })
})
