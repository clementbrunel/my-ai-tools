import { describe, expect, it } from 'vitest'
import { localizeUrls } from './api'

describe('aperçu : images locales', () => {
  it('remplace les images Blizzard par des fichiers locaux, en profondeur', () => {
    const data = {
      avatar: 'https://render.worldofwarcraft.com/forever-eu/character/1/2-avatar.jpg',
      gear: [{ icon: 'https://render.worldofwarcraft.com/forever-eu/icons/56/133141.jpg', name: 'Heaume' }],
      armory: 'https://worldofwarcraft.blizzard.com/fr-fr/forever/eu/armory',
    }
    expect(localizeUrls(data)).toEqual({
      avatar: './persos/forever-eu_character_1_2-avatar.jpg',
      gear: [{ icon: './persos/forever-eu_icons_56_133141.jpg', name: 'Heaume' }],
      armory: 'https://worldofwarcraft.blizzard.com/fr-fr/forever/eu/armory',
    })
  })
})
