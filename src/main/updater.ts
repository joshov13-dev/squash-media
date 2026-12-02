// Keeping SquashMedia up to date.
//
// The installed Windows version and the Linux AppImage download new releases
// in the background (electron-updater, which checks each file against the
// sha512 in latest.yml) and install on restart.
//
// The portable exe, the Mac app and the .deb cannot replace themselves. For
// those, SquashMedia reads SHA256SUMS.txt from the latest release (no GitHub
// API, so no rate limit), finds the file for this copy, downloads it to the
// Downloads folder, checks its SHA-256, then opens or shows it.
//
// The checksum proves the file arrived whole and matches what the release
// lists. It is not a signature: it comes from the same release as the file.
import { join } from 'node:path'
import { app, net, shell } from 'electron'
import type { UpdateState } from '@shared/types'
import { getPreferences, setPreferences } from './preferences'
import {
  assetName,
  downloadVerified,
  findOwnAsset,
  GITHUB_RELEASES,
  type ManualKind,
  OWNER,
  parseSums,
  releaseBase,
  REPO,
  shouldOffer,
  SUMS_FILE,
} from './updateCore'

export const RELEASES_URL = `${GITHUB_RELEASES}/latest`
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000
/** Automated checks never open a window, a browser or an installer. */
const headless = process.env.SQUASHMEDIA_HEADLESS === '1'
/** A local test server, when tests set one. Anything that is not this computer is ignored. */
const base = releaseBase(process.env.SQUASHMEDIA_UPDATE_URL)
const testing = base !== GITHUB_RELEASES

/** Can this copy install an update by itself? */
export function canSelfUpdate(): boolean {
  if (!app.isPackaged || testing) return false
  if (process.platform === 'win32') return !process.env.PORTABLE_EXECUTABLE_DIR
  if (process.platform === 'linux') return Boolean(process.env.APPIMAGE)
  return false
}

/** Which release file a copy that cannot update itself should download. */
function manualKind(): ManualKind {
  if (process.platform === 'darwin') return 'mac'
  if (process.platform === 'linux') return 'deb'
  return 'portable'
}

type AutoUpdater = typeof import('electron-updater').autoUpdater

export class Updater {
  private state: UpdateState = { state: 'idle', current: app.getVersion(), selfUpdate: canSelfUpdate() }
  private timer: NodeJS.Timeout | null = null
  private started = false
  private autoUpdater: AutoUpdater | null = null
  /** Whether the check in progress was asked for (Check now), so a skipped version still shows. */
  private manual = false
  private sha256: string | null = null
  private download: AbortController | null = null

  constructor(private readonly emit: (state: UpdateState) => void) {}

  get current(): UpdateState {
    return this.state
  }

  private set(patch: Partial<UpdateState>): void {
    this.state = { ...this.state, ...patch }
    this.emit(this.state)
  }

  /** Check now and then every few hours. Safe to call again. */
  startAutomatic(): void {
    if (this.started) return
    this.started = true
    // Give the app a moment to settle before going online.
    setTimeout(() => void this.check(), 15_000).unref()
    this.timer = setInterval(() => void this.check(), CHECK_EVERY_MS)
    this.timer.unref()
  }

  stopAutomatic(): void {
    this.started = false
    if (this.timer) clearInterval(this.timer)
    this.timer = null
  }

  /** Look for a new version. manual: the person pressed Check now, so show a skipped version too. */
  async check(manual = false): Promise<UpdateState> {
    if (this.state.state === 'checking' || this.state.state === 'downloading' || this.state.state === 'ready') return this.state
    this.manual = manual
    this.set({ state: 'checking', error: undefined })
    try {
      if (this.state.selfUpdate) await this.checkWithUpdater()
      else await this.checkRelease()
    } catch (e) {
      this.set({ state: 'error', error: friendly(e) })
    }
    this.set({ lastChecked: Date.now() })
    return this.state
  }

  /** Stop offering this version. A newer one, or Check now, brings the offer back. */
  skip(version: string): void {
    if (version !== this.state.version) return
    setPreferences({ skippedVersion: version })
    this.download?.abort()
    // A downloaded installer would otherwise still run when the app quits.
    if (this.autoUpdater) this.autoUpdater.autoInstallOnAppQuit = false
    this.set({ state: 'none', percent: undefined })
  }

  /**
   * The main button. Self-updating copies restart into the new version.
   * The others download their file, then open it (Mac, .deb) or show it
   * in its folder (portable).
   */
  async install(): Promise<void> {
    // A second click while the file is on its way does nothing.
    if (this.state.state === 'downloading' || this.state.state === 'checking') return
    if (this.state.state === 'ready' && this.autoUpdater) {
      if (headless) return
      // isSilent=false shows the installer's progress; forceRunAfter reopens the app.
      this.autoUpdater.quitAndInstall(false, true)
      return
    }
    if (this.state.state === 'ready' && this.state.filePath) {
      if (headless) return
      if (manualKind() === 'portable') shell.showItemInFolder(this.state.filePath)
      else void shell.openPath(this.state.filePath)
      return
    }
    if (this.state.state === 'available' && !this.state.selfUpdate && this.state.fileName && this.sha256) {
      await this.downloadFile(this.state.fileName, this.sha256)
      return
    }
    if (!headless) void shell.openExternal(this.state.url ?? RELEASES_URL)
  }

  /** Stop a download in progress. */
  cancel(): void {
    this.download?.abort()
  }

  private async checkRelease(): Promise<void> {
    const res = await net.fetch(`${base}/latest/download/${SUMS_FILE}`, {
      headers: { 'User-Agent': `SquashMedia/${app.getVersion()}` },
      // Without a limit, a request that never answers leaves the state on
      // "checking" for good, and every later check returns early.
      signal: AbortSignal.timeout(20_000),
    })
    // No list yet: there is no release, or it is still being uploaded.
    if (res.status === 404) return this.set({ state: 'none' })
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`)
    const own = findOwnAsset(parseSums(await res.text()), manualKind(), process.arch)
    if (!own || !shouldOffer(own.version, app.getVersion(), getPreferences().skippedVersion, this.manual)) {
      return this.set({ state: 'none', version: own?.version })
    }
    // The name is rebuilt from the version, never taken from the list as it is.
    if (assetName(manualKind(), own.version, process.arch) !== own.name) return this.set({ state: 'none' })
    this.sha256 = own.sha256
    this.set({
      state: 'available',
      version: own.version,
      fileName: own.name,
      filePath: undefined,
      percent: undefined,
      url: `${GITHUB_RELEASES}/tag/v${own.version}`,
      notes: await releaseNotes(own.version),
    })
  }

  private async downloadFile(name: string, sha256: string): Promise<void> {
    const version = this.state.version!
    this.download = new AbortController()
    this.set({ state: 'downloading', percent: 0, error: undefined })
    try {
      const filePath = await downloadVerified({
        url: `${base}/download/v${version}/${name}`,
        // Test runs keep their downloads inside the throwaway data folder.
        dest: join(testing ? app.getPath('userData') : app.getPath('downloads'), name),
        sha256,
        fetch: (url, init) => net.fetch(url, { ...init, headers: { 'User-Agent': `SquashMedia/${app.getVersion()}` } }),
        signal: this.download.signal,
        onProgress: (percent) => this.set({ percent }),
      })
      this.set({ state: 'ready', filePath, percent: 100 })
    } catch (e) {
      if (this.download.signal.aborted && this.state.state !== 'downloading') return
      if (this.download.signal.aborted) return this.set({ state: 'available', percent: undefined })
      // Keep the offer up with the reason, so the person can try again.
      this.set({ state: 'available', percent: undefined, error: friendly(e) })
    } finally {
      this.download = null
    }
  }

  private async loadUpdater(): Promise<AutoUpdater> {
    if (this.autoUpdater) return this.autoUpdater
    // electron-updater is CommonJS and exposes autoUpdater through a getter,
    // which import() from a bundled CommonJS file does not surface as a named
    // export. Before this lookup, installed copies never updated themselves.
    const mod = (await import('electron-updater')) as typeof import('electron-updater') & { default?: typeof import('electron-updater') }
    const autoUpdater = mod.autoUpdater ?? mod.default?.autoUpdater
    if (!autoUpdater) throw new Error('electron-updater did not load')
    // Download only once we know the person has not skipped this version.
    autoUpdater.autoDownload = false
    // Automated runs never start an installer when they close.
    autoUpdater.autoInstallOnAppQuit = !headless
    autoUpdater.logger = null
    autoUpdater.on('update-available', (info) => {
      if (!shouldOffer(info.version, app.getVersion(), getPreferences().skippedVersion, this.manual)) {
        this.set({ state: 'none', version: info.version })
        return
      }
      autoUpdater.autoInstallOnAppQuit = !headless
      this.set({ state: 'downloading', version: info.version, percent: 0, notes: plainNotes(info.releaseNotes) })
      autoUpdater.downloadUpdate().catch((e: unknown) => this.set({ state: 'error', error: friendly(e) }))
    })
    autoUpdater.on('download-progress', (p) => this.set({ state: 'downloading', percent: Math.round(p.percent) }))
    autoUpdater.on('update-downloaded', (info) => this.set({ state: 'ready', version: info.version, percent: 100 }))
    autoUpdater.on('update-not-available', (info) => this.set({ state: 'none', version: info.version }))
    autoUpdater.on('error', (e) => this.set({ state: 'error', error: friendly(e) }))
    this.autoUpdater = autoUpdater
    return autoUpdater
  }

  private async checkWithUpdater(): Promise<void> {
    const autoUpdater = await this.loadUpdater()
    const result = await Promise.race([
      autoUpdater.checkForUpdates(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('ETIMEDOUT: the update check took too long')), 30_000).unref()),
    ])
    if (!result?.isUpdateAvailable && this.state.state === 'checking') this.set({ state: 'none' })
  }
}

/** Release notes as plain text, or nothing. Best effort: the GitHub API is rate limited. */
async function releaseNotes(version: string): Promise<string | undefined> {
  if (testing) return undefined
  try {
    const res = await net.fetch(`https://api.github.com/repos/${OWNER}/${REPO}/releases/tags/v${version}`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': `SquashMedia/${app.getVersion()}` },
      signal: AbortSignal.timeout(8_000),
    })
    if (!res.ok) return undefined
    return plainNotes(((await res.json()) as { body?: string }).body)
  } catch {
    return undefined
  }
}

function plainNotes(notes: unknown): string | undefined {
  const text = typeof notes === 'string' ? notes : Array.isArray(notes) ? notes.map((n: { note?: string }) => n.note ?? '').join('\n') : ''
  const plain = text
    .replace(/<[^>]+>/g, '')
    .replace(/\r\n/g, '\n')
    .trim()
  return plain ? plain.slice(0, 4000) : undefined
}

function friendly(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e)
  if (/checksum/i.test(text)) return text
  if (/ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|TimeoutError|aborted due to timeout|net::ERR_|getaddrinfo/i.test(text))
    return 'Could not reach GitHub. Check the internet connection.'
  if (/rate limit|403/i.test(text)) return 'GitHub is busy. SquashMedia will try again later.'
  if (/answered 404/i.test(text)) return 'The new version is not ready to download yet. Try again later.'
  if (/ENOSPC/i.test(text)) return 'There is not enough free space in the Downloads folder.'
  return text.split('\n')[0].slice(0, 200)
}
