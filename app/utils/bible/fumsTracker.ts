// Api.Bible's Fair Use Management System: its terms require every display of
// its texts to be reported from the reader's browser.
// https://docs.api.bible/guides/fair-use
export const FUMS_SCRIPT_URL = 'https://pkg.api.bible/fumsV3.min.js'

type FumsCommand = (...args: unknown[]) => void

declare global {
  interface Window {
    fums?: FumsCommand
    fumsData?: unknown[]
  }
}

// The script is only loaded once a chapter needs it, so versions from our own
// database never pull in the third party. Until it loads, the official stub
// (kept as is, `arguments` included) queues calls in `fumsData` for the script to replay.
function getFums(): FumsCommand {
  if (!window.fums) {
    window.fumsData = window.fumsData || []
    window.fums = function () {
      window.fumsData!.push(arguments)
    }

    const script = document.createElement('script')
    script.src = FUMS_SCRIPT_URL
    script.async = true
    document.head.appendChild(script)
  }

  return window.fums
}

export function trackFumsView(token: string): void {
  getFums()('trackView', token)
}
