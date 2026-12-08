// ⚠️ DONNÉES D'EXEMPLE — structure seulement, pas les vrais arbres de WoW Forever.
// Elles servent à faire tourner le calculateur en attendant les données Forever
// (voir README.md du projet, section « Données de talents »).
import type { ClassTalents } from '../types'

const data: ClassTalents = {
  classId: 'guerrier',
  placeholder: true,
  trees: [
    {
      id: 'armes', name: 'Armes', icon: 'ability_warrior_savageblow',
      talents: [
        { id: 'parry', name: 'Parade améliorée', icon: 'ability_parry', row: 0, col: 0, maxRank: 5, ranks: ['+1 % de chances de parer par rang.'] },
        { id: 'heroic', name: 'Frappe héroïque améliorée', icon: 'ability_rogue_ambush', row: 0, col: 1, maxRank: 3, ranks: ['Réduit le coût en rage de Frappe héroïque de 1 par rang.'] },
        { id: 'rend', name: 'Pourfendre amélioré', icon: 'ability_gouge', row: 1, col: 0, maxRank: 3, ranks: ['+15 % de dégâts de saignement par rang.'] },
        { id: 'tactical', name: 'Maîtrise tactique', icon: 'spell_nature_enchantarmor', row: 1, col: 2, maxRank: 5, ranks: ['Conserve 5 points de rage de plus par rang en changeant de posture.'] },
        { id: 'deep', name: 'Blessures profondes', icon: 'ability_backstab', row: 2, col: 1, maxRank: 3, ranks: ['Les coups critiques font saigner la cible (20 % des dégâts d\'arme par rang).']},
        { id: 'sweep', name: 'Attaques circulaires', icon: 'ability_rogue_slicedice', row: 4, col: 1, maxRank: 1, ranks: ['Les 5 prochaines attaques touchent une cible supplémentaire.'] },
        { id: 'ms', name: 'Frappe mortelle', icon: 'ability_warrior_savageblow', row: 6, col: 1, maxRank: 1, ranks: ['Frappe instantanée qui réduit les soins reçus par la cible de 50 %.'], requires: 'sweep' },
      ],
    },
    {
      id: 'fureur', name: 'Fureur', icon: 'ability_warrior_innerrage',
      talents: [
        { id: 'shout', name: 'Cri de guerre renforcé', icon: 'ability_warrior_battleshout', row: 0, col: 1, maxRank: 5, ranks: ['+5 % d\'effet du Cri de guerre par rang.'] },
        { id: 'cruelty', name: 'Cruauté', icon: 'ability_rogue_eviscerate', row: 0, col: 2, maxRank: 5, ranks: ['+1 % de chances de coup critique en mêlée par rang.'] },
        { id: 'unbridled', name: 'Colère débridée', icon: 'spell_nature_stoneclawtotem', row: 1, col: 1, maxRank: 5, ranks: ['8 % de chances par rang de générer 1 rage supplémentaire en mêlée.'] },
        { id: 'flurry', name: 'Rafale', icon: 'ability_ghoulfrenzy', row: 3, col: 2, maxRank: 5, ranks: ['Après un critique, vitesse d\'attaque +10 % à +30 % pendant 3 coups.'] },
        { id: 'bt', name: 'Sanguinaire', icon: 'spell_nature_bloodlust', row: 6, col: 1, maxRank: 1, ranks: ['Attaque instantanée basée sur la puissance d\'attaque, rend des PV.'] },
      ],
    },
    {
      id: 'protection', name: 'Protection', icon: 'ability_warrior_defensivestance',
      talents: [
        { id: 'block', name: 'Blocage au bouclier amélioré', icon: 'ability_defend', row: 0, col: 1, maxRank: 5, ranks: ['+1 % de chances de bloquer par rang.'] },
        { id: 'anticip', name: 'Anticipation', icon: 'spell_nature_mirrorimage', row: 0, col: 2, maxRank: 5, ranks: ['+2 en Défense par rang.'] },
        { id: 'tough', name: 'Robustesse', icon: 'spell_holy_devotion', row: 1, col: 2, maxRank: 5, ranks: ['+2 % d\'armure des objets par rang.'] },
        { id: 'laststand', name: 'Dernier rempart', icon: 'spell_holy_ashestoashes', row: 2, col: 1, maxRank: 1, ranks: ['+30 % de PV max pendant 20 s.'] },
        { id: 'defiance', name: 'Défi', icon: 'ability_warrior_innerrage', row: 4, col: 2, maxRank: 5, ranks: ['+3 % de menace en posture défensive par rang.'] },
        { id: 'slam', name: 'Heurt de bouclier', icon: 'inv_shield_05', row: 6, col: 1, maxRank: 1, ranks: ['Frappe au bouclier qui dissipe un effet magique de la cible.'], requires: 'laststand' },
      ],
    },
  ],
}

export default data
