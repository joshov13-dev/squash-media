import type {
  AppInfo,
  AppPreferences,
  HardwareProfile,
  HistoryRun,
  ImageOriginal,
  IntegrationResult,
  IntegrationsInfo,
  ImagePreviewRequest,
  ImagePreviewResult,
  JobRequest,
  LegalFileId,
  JobUpdate,
  MediaFile,
  QueueStats,
  ResolveResult,
  SystemLoad,
  UndoResult,
  UpdateState,
  VideoPreviewRequest,
  WatchStatus,
  VideoPreviewResult,
  WhenDone,
} from './types'
import type { TermsState } from './terms'

export const IPC = {
  appInfo: 'app:info',
  hardware: 'hardware:get',
  openFiles: 'dialog:open-files',
  openFolder: 'dialog:open-folder',
  chooseOutputFolder: 'dialog:output-folder',
  resolveMedia: 'media:resolve',
  thumbnail: 'media:thumbnail',
  imageOriginal: 'preview:image-original',
  previewImage: 'preview:image',
  previewVideo: 'preview:video',
  cancelVideoPreview: 'preview:video-cancel',
  enqueue: 'queue:enqueue',
  cancelJob: 'queue:cancel',
  cancelAll: 'queue:cancel-all',
  revealInFolder: 'shell:reveal',
  openPath: 'shell:open',
  powerAction: 'power:action',
  setPreferences: 'app:set-preferences',
  historyList: 'history:list',
  historyUndoRun: 'history:undo-run',
  historyUndoEntry: 'history:undo-entry',
  copyText: 'clipboard:write',
  watchStatus: 'watch:status',
  getWatchStatus: 'watch:get-status',
  watchFound: 'watch:found',
  getLoginItem: 'app:get-login-item',
  updateState: 'update:state',
  integrations: 'ai:info',
  connectAiApp: 'ai:connect',
  installCommand: 'ai:install-command',
  getLogText: 'logs:get-text',
  getLogPath: 'logs:get-path',
  openLogsFolder: 'logs:open-folder',
  getUpdateState: 'update:get',
  checkForUpdate: 'update:check',
  installUpdate: 'update:install',
  skipUpdate: 'update:skip',
  cancelUpdate: 'update:cancel',
  setLoginItem: 'app:set-login-item',
  getTerms: 'terms:get',
  acceptTerms: 'terms:accept',
  legalFiles: 'legal:files',
  openLegalFile: 'legal:open',
  // main -> renderer
  jobUpdate: 'queue:update',
  queueStats: 'queue:stats',
  systemLoad: 'system:load',
  openPaths: 'app:open-paths',
  takeOpenPaths: 'app:take-open-paths',
} as const

export type Unsubscribe = () => void

/** The API exposed to the renderer as `window.api`. */
export interface SquashApi {
  platform: NodeJS.Platform
  getAppInfo(): Promise<AppInfo>
  getHardwareProfile(): Promise<HardwareProfile>
  pickFiles(): Promise<string[]>
  pickFolder(): Promise<string | null>
  chooseOutputFolder(): Promise<string | null>
  getPathForFile(file: File): string
  resolveMedia(paths: string[]): Promise<ResolveResult>
  getThumbnail(file: MediaFile): Promise<string | null>
  getImageOriginal(filePath: string): Promise<ImageOriginal>
  /** Resolves null when a newer request replaced this one. */
  previewImage(req: ImagePreviewRequest): Promise<ImagePreviewResult | null>
  previewVideo(req: VideoPreviewRequest): Promise<VideoPreviewResult | null>
  cancelVideoPreview(): Promise<void>
  enqueue(jobs: JobRequest[]): Promise<void>
  cancelJob(jobId: string): Promise<void>
  cancelAll(): Promise<void>
  revealInFolder(path: string): Promise<void>
  openPath(path: string): Promise<void>
  setPreferences(prefs: AppPreferences): Promise<void>
  /** Newest first, including runs from the command line and AI apps. */
  listHistory(limit?: number): Promise<HistoryRun[]>
  undoRun(runId: string): Promise<UndoResult[]>
  undoEntry(runId: string, jobId: string): Promise<UndoResult>
  copyText(text: string): Promise<void>
  getWatchStatus(): Promise<WatchStatus[]>
  onWatchStatus(cb: (status: WatchStatus[]) => void): Unsubscribe
  /** New files in a watched folder, once they have finished being written. */
  onWatchFound(cb: (found: { watchId: string; paths: string[] }) => void): Unsubscribe
  /** Whether SquashMedia starts (minimised) when the user signs in. Null where not supported. */
  getLoginItem(): Promise<boolean | null>
  setLoginItem(open: boolean): Promise<void>
  getUpdateState(): Promise<UpdateState>
  checkForUpdate(): Promise<UpdateState>
  /** Restart into a downloaded update, download this copy's new file, or open the downloaded file. */
  installUpdate(): Promise<void>
  /** Stop offering this version until a newer one comes out. */
  skipUpdate(version: string): Promise<void>
  /** Stop a download in progress. */
  cancelUpdate(): Promise<void>
  onUpdateState(cb: (state: UpdateState) => void): Unsubscribe
  /** AI apps found on this computer and whether SquashMedia is connected to them. */
  getIntegrations(): Promise<IntegrationsInfo>
  connectAiApp(id: string, connect: boolean): Promise<IntegrationResult>
  /** Install the "squashmedia" terminal command. */
  installCommand(): Promise<IntegrationResult>
  /** The recent log text, for "Copy the log". */
  getLogText(): Promise<string>
  getLogPath(): Promise<string>
  openLogsFolder(): Promise<void>
  /** Whether the terms need accepting before compressing (first run, every six months, or when they change). */
  getTerms(): Promise<TermsState>
  acceptTerms(): Promise<TermsState>
  /** The licence and terms files present in this copy. */
  getLegalFiles(): Promise<LegalFileId[]>
  openLegalFile(id: LegalFileId): Promise<void>
  /** Put the PC to sleep or shut it down once the queue is finished. */
  powerAction(action: Exclude<WhenDone, 'nothing'>): Promise<void>
  onJobUpdate(cb: (update: JobUpdate) => void): Unsubscribe
  onQueueStats(cb: (stats: QueueStats) => void): Unsubscribe
  onSystemLoad(cb: (load: SystemLoad) => void): Unsubscribe
  onOpenPaths(cb: (paths: string[]) => void): Unsubscribe
  /** Paths opened before the window was ready (from the command line or Explorer). */
  takeOpenPaths(): Promise<string[]>
}
