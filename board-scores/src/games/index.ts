import type { Game, GameDef } from '../core/types'
import { flip7 } from './flip7'
import { libre } from './libre'
import { odin } from './odin'
import { pilipili } from './pilipili'
import { seasalt } from './seasalt'
import { sevenwonders } from './sevenwonders'

/** Every game, in the order of the home page. The keys are saved in the games: never rename them. */
export const GAMES: Record<string, GameDef<any>> = { odin, seasalt, flip7, sevenwonders, pilipili, libre }

export const gameName = (g: Game) => g.titre || GAMES[g.jeu].nom
