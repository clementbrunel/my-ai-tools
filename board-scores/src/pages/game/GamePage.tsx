import { useSession } from '../../core/session'
import { useGames } from '../../core/store'
import { GAMES } from '../../games'
import { FinishedGames, newestFirst, OngoingGames } from '../../shared/GameLists'
import { Header } from '../../shared/Header'
import { Rules } from '../../shared/Rules'
import { NewGameForm } from './NewGameForm'

/** The page of one game: start a new one, find the previous ones, read the rules. */
export function GamePage({ id }: { id: string }) {
  const all = newestFirst(useGames()),
    mine = all.filter((g) => g.jeu === id),
    { form } = useSession(),
    { options } = form?.jeu === id ? form : (mine[0] ?? {})
  return (
    <>
      <Header title="Nouvelle partie" />
      <div className="wrap">
        <NewGameForm id={id} all={all} />
        <div className="past">
          <OngoingGames games={mine} />
          <FinishedGames games={mine} />
          <Rules def={GAMES[id]} options={options} />
        </div>
      </div>
    </>
  )
}
