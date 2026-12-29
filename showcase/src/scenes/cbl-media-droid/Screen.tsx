import type { Lang } from '../../apps'
import { filesOf, folderCount, type TvState } from './browser'
import { folders, txt } from './data'
import Picture from './Picture'

const FolderIcon = () => <svg className="mdroid-folder" viewBox="0 0 24 24" aria-hidden="true"><path fill="#FFC857" d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8z" /></svg>
const PlayIcon = () => <svg className="mdroid-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="#F2F2F2" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM10 16.5v-9l6 4.5z" /></svg>

/** The app on the TV: folder grid, or one photo / video full screen. */
export default function Screen({ state, lang, onOpen }: { state: TvState; lang: Lang; onOpen: (index: number) => void }) {
  const files = filesOf(state)
  if (state.viewing !== null) {
    const f = files[state.viewing]
    return (
      <div className={`mdroid-view${state.playing ? ' playing' : ''}`}>
        <Picture kind={f.picture} />
        {f.video && !state.playing && <PlayIcon />}
        {!state.playing && <p>{state.viewing + 1} / {files.length}&ensp;{f.name[lang]}</p>}
      </div>
    )
  }
  const drive = txt[lang].drive
  const offset = folderCount(state)
  const tiles = [...(offset ? folders : []), ...files]
  return (
    <div className="mdroid-browser">
      <p className="mdroid-title">{state.folder === null ? drive : `${drive}  ›  ${folders[state.folder].name[lang]}`}</p>
      <div className="mdroid-grid">
        {tiles.map((tile, i) => (
          <button key={tile.name.fr} tabIndex={-1} className={`mdroid-tile${i === state.selected ? ' on' : ''}`} onClick={() => onOpen(i)}>
            {'picture' in tile ? <Picture kind={tile.picture} /> : <FolderIcon />}
            {'picture' in tile && tile.video && <PlayIcon />}
            <span>{tile.name[lang]}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
