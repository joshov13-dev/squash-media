import { ExternalLink, FileText } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { LegalFileId } from '@shared/types'
import { api } from '@renderer/lib/api'
import { useSystem } from '@renderer/store/systemStore'
import { Button } from '../ui/controls'
import { Group } from './Group'

const REPO = 'https://github.com/joshov13-dev/squash-media'

const FILES: Array<{ id: LegalFileId; label: string }> = [
  { id: 'terms', label: 'Terms and disclaimer' },
  { id: 'licence', label: 'SquashMedia licence (MIT)' },
  { id: 'third-party', label: 'Third-party licences' },
  { id: 'ffmpeg-licence', label: 'FFmpeg licence (GPL-3.0)' },
  { id: 'ffmpeg-source', label: 'FFmpeg source code' },
  { id: 'chromium', label: 'Chromium and Electron notices' },
]

export function AboutPane() {
  const app = useSystem((s) => s.app)
  const ffmpeg = useSystem((s) => s.hardware?.ffmpegVersion)
  const terms = useSystem((s) => s.terms)
  const [available, setAvailable] = useState<LegalFileId[] | null>(null)

  useEffect(() => {
    void api.getLegalFiles().then(setAvailable)
  }, [])

  return (
    <div className="space-y-7">
      <Group title="About">
        <p className="num text-[12px] text-ink-3">
          SquashMedia {app?.version} · {app?.platform}
          {ffmpeg ? ` · FFmpeg ${ffmpeg}` : ''}
        </p>
        <p className="text-[12px] leading-snug text-ink-3">Free and open source. Your photos and videos never leave this computer.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="raised" onClick={() => window.open(REPO)}>
            <ExternalLink size={13} /> Website and source
          </Button>
          <Button size="sm" variant="raised" onClick={() => window.open(`${REPO}/issues/new`)}>
            <ExternalLink size={13} /> Report a problem
          </Button>
        </div>
      </Group>

      <Group title="Licences and terms">
        {terms?.acceptedAt && (
          <p className="text-[12px] text-ink-3">
            Terms accepted {new Date(terms.acceptedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        )}
        <ul className="space-y-1">
          {FILES.filter((f) => available?.includes(f.id)).map((f) => (
            <li key={f.id}>
              <button
                type="button"
                onClick={() => void api.openLegalFile(f.id)}
                className="flex items-center gap-2 rounded-md px-1.5 py-1 text-left text-[13px] text-ink-2 hover:bg-hover hover:text-ink"
              >
                <FileText size={14} className="text-ink-3" /> {f.label}
              </button>
            </li>
          ))}
        </ul>
        {available && available.length < FILES.length && (
          <p className="text-[12px] text-ink-3">Some files only come with the installed app, not when running from source.</p>
        )}
      </Group>
    </div>
  )
}
