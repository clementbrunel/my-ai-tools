// Tier list donjons WoW Forever — reprise de l'artefact « Tier list donjons » (oct.-nov. 2026).
// m = Mobalytics, a = moyenne Axeetech (Mobalytics + wow.gg), p = Playhub.
// Pour mettre à jour un classement : modifier `t` (tier retenu en donjon) et les notes sources.
import type { ClassId } from '../../lib/classes'

export type Tier = 'S' | 'A' | 'B' | 'C'
export type SpecRole = 'melee' | 'range' | 'tank' | 'heal'

export interface TierSpec {
  id: string
  c: ClassId
  n: string
  ic: string
  t: Tier
  r: SpecRole
  m: string
  a: string
  p: string
  why: string
  plus: string[]
  moins: string[]
}

export const TIERS: { t: Tier; color: string; label: string }[] = [
  { t: 'S', color: '#ff7f7f', label: 'Le top' },
  { t: 'A', color: '#ffbf7f', label: 'Très fort' },
  { t: 'B', color: '#ffdf7f', label: 'Correct' },
  { t: 'C', color: '#d4f27f', label: 'À la traîne' },
]

export const ROLE_LABEL: Record<SpecRole, string> = {
  melee: 'Mêlée', range: 'Distance', tank: 'Tank', heal: 'Soigneur',
}

const DPS: TierSpec[] = [
  { id: 'fury', c: 'guerrier', n: 'Fureur', ic: 'ability_warrior_innerrage', t: 'S', r: 'melee', m: 'A', a: 'S', p: 'A',
    why: "Mobalytics le décrit comme le roi de la cleave plutôt que le meilleur en mono-cible : exactement ce qu'on veut en donjon. Tourbillon (Whirlwind) sur chaque pack, Sanguinaire (Bloodthirst) et Exécution sur les boss.",
    plus: ['Meilleure cleave du jeu', 'Mobile, rythme nerveux', 'Profite à fond des gros pulls du tank'],
    moins: ['Perd beaucoup quand il est sorti de la mêlée', 'Quelques doutes sur la montée en puissance de Sanguinaire avec l\'équipement'] },
  { id: 'demo', c: 'demoniste', n: 'Démonologie', ic: 'spell_shadow_metamorphosis', t: 'S', r: 'range', m: 'S', a: 'A', p: 'S',
    why: "Deux sources sur trois la mettent en S. Dégâts élevés et très gros plafond grâce au familier qui s'aligne sur tes stats, et une solidité rare pour un DPS distance, appréciable quand un pack déborde le tank.",
    plus: ['Très résistant pour un tissu', 'Fort potentiel avec Pacte démoniaque', 'Excellent aussi en solo'],
    moins: ['Tout repose sur la gestion du familier', 'Le Diablotin a peu de points de vie'] },
  { id: 'destro', c: 'demoniste', n: 'Destruction', ic: 'spell_shadow_rainoffire', t: 'S', r: 'range', m: 'A', a: 'A', p: 'A',
    why: "Monte d'un cran en donjon : Mobalytics souligne une forte cleave et une forte zone, de gros critiques et une bonne mobilité, et Playhub la trouve idéale pour basculer vite sur la cible prioritaire. Incinérer (Incinerate) semble anormalement fort en ce moment.",
    plus: ['Zone et cleave excellentes', 'Gros critiques, change de cible vite', 'Bonne mobilité pour un lanceur'],
    moins: ['Répartition des talents moins confortable que Démonologie', 'Incinérer pourrait être corrigé (nerf)'] },
  { id: 'surv', c: 'chasseur', n: 'Survie', ic: 'ability_hunter_camouflage', t: 'A', r: 'melee', m: 'S', a: 'A', p: 'B',
    why: "Le correctif du 4 décembre a réduit les dégâts de tous les chasseurs et mis Salve (Volley) sous un temps de recharge de 30 s ; Axeetech la fait passer de S à A. En version « weave » (alterner mêlée et tir), elle reste une des meilleures spés du jeu, mais sa zone sur les packs est moins constante qu'avant.",
    plus: ['Dégâts bruts toujours parmi les plus hauts', 'Bon dégât de zone (pièges, saignements)', 'Mobile'],
    moins: ['Exigeante : beaucoup d\'actions par minute', 'Salve (Volley) limitée à une fois toutes les 30 s', 'Loup solitaire (Lone Wolf) ramené à +15 % de dégâts sans familier'] },
  { id: 'fire', c: 'mage', n: 'Feu', ic: 'spell_fire_firebolt02', t: 'A', r: 'range', m: 'S', a: 'S', p: 'A',
    why: "Top 3 en raid, mais redescend en A en donjon : Playhub note qu'il tire peu de valeur de ses sorts face à beaucoup de petits monstres à faible vie, là où Embrasement (Ignite) n'a pas le temps de tourner. Sur les boss, il reste monstrueux.",
    plus: ['Deux builds viables (Combustion ou Éclair de givrefeu + Doigts de givre)', 'Énorme sur les boss, scale très bien avec le critique'],
    moins: ['Fragile', 'Très dépendant de l\'équipement', 'Moins rentable sur les packs qui meurent vite'] },
  { id: 'frost', c: 'mage', n: 'Givre', ic: 'spell_frost_frostbolt02', t: 'A', r: 'range', m: 'A', a: 'C', p: 'B',
    why: "Le grand gagnant du passage raid → donjon. Faible sur un boss, mais Playhub insiste sur sa forte zone et sa capacité à contrôler les packs avec les racines et ralentissements : il facilite la vie du tank et du soigneur.",
    plus: ['Très forte zone', 'Contrôle des packs (Nova de givre, ralentissements)', 'Jeu sûr pour les groupes moyens'],
    moins: ['Dégâts mono-cible inférieurs aux autres mages', 'Repose sur Cône de froid, que Mobalytics s\'attend à voir nerfé'] },
  { id: 'combat', c: 'voleur', n: 'Combat', ic: 'ability_backstab', t: 'A', r: 'melee', m: 'B', a: 'B', p: 'S',
    why: "En donjon, Déluge de lames (Blade Flurry) lui donne une cleave très forte et de gros pics de dégâts sur plusieurs cibles. Playhub le met en S ; Mobalytics le juge sous-réglé pour l'instant, alors que les développeurs ont dit que les voleurs devaient finir en tête.",
    plus: ['Cleave très forte avec Déluge de lames', 'Bonne mono-cible (toucher, Éviscération moins chère)', 'Potentiel de buff annoncé pour les voleurs'],
    moins: ['Réglage actuel en dessous des promesses', 'Zone limitée aux packs serrés'] },
  { id: 'enh', c: 'chaman', n: 'Amélioration', ic: 'spell_shaman_improvedstormstrike', t: 'A', r: 'melee', m: 'B', a: 'A', p: 'B',
    why: "La spé qui divise le plus : S chez wow.gg, B chez Mobalytics. En donjon, la cleave Furie-des-vents (Windfury) + Nova de feu et le soutien au groupe par les totems la placent en A solide.",
    plus: ['Cleave Windfury / Nova de feu', 'Totems utiles à tout le groupe', 'Rotation peu exigeante'],
    moins: ['Doit rester au corps à corps', 'Gourmand en mana sur les longs enchaînements'] },
  { id: 'arcane', c: 'mage', n: 'Arcanes', ic: 'spell_holy_magicalsentry', t: 'A', r: 'range', m: 'A', a: 'A', p: 'A',
    why: "Classé A partout : gros burst et rotation tranquille. En donjon, sa gestion de mana (dépendante d'Innervation) devient le vrai frein quand on enchaîne les packs sans pause.",
    plus: ['Burst élevé', 'Rotation détendue'],
    moins: ['Le mana fond vite', 'Très dépendant de l\'équipement et vulnérable', 'Actuellement moins bon que le Feu'] },
  { id: 'ret', c: 'paladin', n: 'Vindicte', ic: 'spell_holy_auraoflight', t: 'A', r: 'melee', m: 'B', a: 'A', p: 'B',
    why: "Comme l'Amélioration, les avis divergent (S chez wow.gg, B ailleurs). Dégâts corrects, deux builds viables et surtout de très bonnes défenses : un DPS qui ne meurt pas, c'est précieux en donjon.",
    plus: ['Très solide défensivement', 'Beaucoup d\'améliorations de confort', 'Jeu de sceaux et Jugements varié'],
    moins: ['Alterner les sceaux consomme beaucoup de mana', 'Dégâts moins explosifs que le haut du panier'] },
  { id: 'mm', c: 'chasseur', n: 'Précision', ic: 'ability_hunter_focusedaim', t: 'B', r: 'range', m: 'A', a: 'B', p: 'S',
    why: "Le nerf du 4 décembre touche tous les chasseurs : Tir des Arcanes (Arcane Shot) perd environ 30 % de dégâts, l'Aura de précision (Trueshot Aura) est réduite et Salve (Volley) passe sous un temps de recharge de 30 s. Axeetech le descend en B ; en donjon, sa zone déjà modeste en pâtit, même s'il reste solide sur un boss.",
    plus: ['Bonne mono-cible', 'Aura de groupe', 'Accessible, joue à distance'],
    moins: ['Zone faible sur les gros packs, Salve moins disponible', 'Tir des Arcanes nettement affaibli'] },
  { id: 'bm', c: 'chasseur', n: 'Maîtrise des bêtes', ic: 'ability_hunter_bestialdiscipline', t: 'B', r: 'range', m: 'A', a: 'B', p: 'A',
    why: "En weave, Mobalytics le met en A ; sans weave, il tombe en B. Le familier scale avec tes stats et frappe pendant que tu bouges, mais une partie des dégâts dépend de la présence du pet sur la bonne cible, ce qui est moins fiable sur des packs.",
    plus: ['Très simple en version sans weave', 'Fort en début d\'endgame', 'Dégâts en mouvement'],
    moins: ['Dépend du familier', 'Moins de zone que Survie ou Précision'] },
  { id: 'arms', c: 'guerrier', n: 'Armes', ic: 'ability_warrior_savageblow', t: 'B', r: 'melee', m: 'B', a: 'B', p: 'B',
    why: "B partout, mais Playhub note qu'il gagne plus de valeur dans les combats à plusieurs cibles grâce à Attaques circulaires (Sweeping Strikes). Viable en deux-mains, plus faible que Fureur sur un boss.",
    plus: ['Bonne cleave', 'Rotation plaisante avec Fulgurance (Overpower)'],
    moins: ['Mono-cible en retrait', 'Moins de dégâts que Fureur dans l\'ensemble'] },
  { id: 'shadow', c: 'pretre', n: 'Ombre', ic: 'spell_shadow_shadowwordpain', t: 'B', r: 'range', m: 'A', a: 'A', p: 'B',
    why: "A chez Mobalytics et Axeetech, aidée depuis le 7 décembre par un Tissage de l'ombre (Shadow Weaving) plus fort, mais B chez Playhub. En donjon, les packs meurent souvent avant que les DoT rapportent, et chaque déplacement coupe Fouet mental (Mind Flay).",
    plus: ['Dégâts continus solides', 'Peu exigeant', 'Bonne utilité de groupe'],
    moins: ['Les déplacements coupent Fouet mental', 'Les DoT rentabilisent mal les packs courts'] },
  { id: 'feral', c: 'druide', n: 'Farouche (chat)', ic: 'ability_druid_catform', t: 'B', r: 'melee', m: 'B', a: 'A', p: 'B',
    why: "Spé basée sur les saignements, très mobile, avec une bonne utilité druide. Elle demande de se placer dans le dos pour Lambeau (Shred) et du mana pour l'énergie supplémentaire, deux contraintes gênantes dans le chaos d'un pack.",
    plus: ['Très mobile', 'Utilité druide (rez en combat, buffs)'],
    moins: ['Dépend du placement derrière la cible', 'Besoin d\'une arme spéciale (Manual Crowd Pummeler) pour bien tourner'] },
  { id: 'affli', c: 'demoniste', n: 'Affliction', ic: 'spell_shadow_deathcoil', t: 'B', r: 'range', m: 'B', a: 'B', p: 'A',
    why: "Bonne pour répartir des DoT sur plusieurs ennemis, mais Mobalytics juge Wrack sous-réglé et la hâte n'accélère ni les DoT ni les canalisations. Les autres démonistes font mieux en donjon.",
    plus: ['DoT multi-cibles', 'Deux builds viables'],
    moins: ['Wrack trop faible actuellement', 'La hâte ne profite pas aux DoT'] },
  { id: 'balance', c: 'druide', n: 'Équilibre', ic: 'spell_nature_starfall', t: 'B', r: 'range', m: 'B', a: 'B', p: 'B',
    why: "B dans les trois classements. Ouragan (Hurricane) donne de la zone et la Forme de sélénien offre du critique à tout le groupe, mais les dégâts restent moyens.",
    plus: ['Zone avec Ouragan', 'Buff de critique pour le groupe', 'Peu d\'actions à gérer'],
    moins: ['Dégâts moyens', 'Les Colères (Wrath) bon marché tapent peu'] },
  { id: 'assa', c: 'voleur', n: 'Assassinat', ic: 'ability_rogue_eviscerate', t: 'B', r: 'melee', m: 'C', a: 'B', p: 'A',
    why: "Aussi bon que Combat en mono-cible selon Playhub, mais avec une cleave nettement plus faible : il brille quand le combat est surtout sur une seule cible, ce qui est rarement le cas en donjon. Son talent ultime Venom ne vaut pas le coup pour l'instant.",
    plus: ['Mono-cible au niveau de Combat'],
    moins: ['Cleave faible', 'Talent ultime décevant'] },
  { id: 'sub', c: 'voleur', n: 'Finesse', ic: 'ability_stealth', t: 'C', r: 'melee', m: 'C', a: 'B', p: 'A',
    why: "Même profil qu'Assassinat (bonne mono-cible, cleave faible), avec un talent ultime Thousand Cuts jugé décevant. Mobalytics ne s'attend pas à ce qu'elle devienne la meilleure spé voleur.",
    plus: ['Mono-cible correcte'],
    moins: ['Peu de zone', 'Talent ultime faible', 'Combat fait mieux en donjon'] },
  { id: 'elem', c: 'chaman', n: 'Élémentaire', ic: 'spell_nature_lightning', t: 'C', r: 'range', m: 'D', a: 'C', p: 'B',
    why: "Considéré comme inachevé : Mobalytics le met en D, avec une Chaîne d'éclairs trop faible pour être lancée, un scaling des sorts bancal et une Explosion de lave faible. Un gros rééquilibrage est attendu.",
    plus: ['Bon burst avec Maîtrise élémentaire', 'Utilité du chaman'],
    moins: ['Chaîne d\'éclairs inutilisable en zone', 'Dégâts soutenus faibles'] },
]

const TANKS: TierSpec[] = [
  { id: 'protw', c: 'guerrier', n: 'Protection', ic: 'ability_warrior_defensivestance', t: 'S', r: 'tank', m: 'S', a: 'S', p: 'S',
    why: "S partout. Vengeance (Revenge), remaniée et à 5 de rage, génère énormément de menace, et Défi plus Bastion ajoutent de la menace passive dès qu'on porte un bouclier : Mobalytics décrit le tanking en donjon comme très fluide. Playhub le juge en revanche plus exigeant pour un débutant en donjon.",
    plus: ['Menace très solide, Heurt de bouclier (Shield Slam) scale avec la valeur de blocage', 'Maîtrise du blocage + Dernier rempart et Mur protecteur pour les urgences', 'La rage tombe sur chaque blocage, esquive ou parade', 'Coup de tonnerre utilisable en posture défensive'],
    moins: ['Demande de tabuler entre les cibles, interrompre et gérer sa rage', 'Piège classique : tout claquer en Frappe héroïque et se retrouver à sec'] },
  { id: 'protp', c: 'paladin', n: 'Protection', ic: 'spell_holy_devotionaura', t: 'A', r: 'tank', m: 'A', a: 'A', p: 'A',
    why: "Un bon tank de donjon selon Playhub, avec de vrais temps de recharge défensifs. Consécration reste l'outil de menace de zone (un peu affaiblie), dopée par Fureur vertueuse (+90 % de menace Sacré). Grosse nouveauté : Seal of Fury transforme le Jugement en provocation à 10 mètres.",
    plus: ['Très bonne menace sur les petits packs', 'Templar\'s Bulwark : bouclier égal à 100 % de tes PV pendant 8 s', 'Provocation à distance via le Jugement'],
    moins: ['Le mana : il n\'en récupère que si des monstres de mêlée le frappent', 'Aucune interruption, les packs de lanceurs restent pénibles', 'Pas de réduction de dégâts classique'] },
  { id: 'bear', c: 'druide', n: 'Farouche (ours)', ic: 'ability_racial_bearform', t: 'B', r: 'tank', m: 'B', a: 'S', p: 'B',
    why: "Un vrai tank de donjon avec une énorme réserve de PV et d'armure, et une des sources le met même au niveau du Guerrier. Mais en donjon, Balayage (Swipe) ne touche que trois cibles : les gros pulls deviennent laborieux, et contre les lanceurs il dépend du groupe pour interrompre.",
    plus: ['Beaucoup de PV, d\'armure et d\'esquive', 'Écorce et Régénération frénétique (jusqu\'à 100 % des PV)', 'Le DPS de l\'arme compte désormais en forme d\'ours', 'Peut passer en chat ou en soin selon le besoin'],
    moins: ['Balayage limité à 3 cibles', 'Pas de bouclier ni de blocage : dépend davantage du soigneur', 'Peu de réponses aux sorts ennemis'] },
  { id: 'shtank', c: 'chaman', n: 'Amélioration (tank)', ic: 'spell_nature_stoneclawtotem', t: 'C', r: 'tank', m: 'C', a: '—', p: '—',
    why: "Option de niche que seul Mobalytics classe. Sa menace est étonnamment bonne (Arme croque-roc, Horion de terre, Nova de feu autour d'un totem) et le Totem de griffes de pierre attire les monstres proches. Il porte cependant de la maille et n'a pas de vraie provocation.",
    plus: ['Menace surprenante', 'Nova de feu efficace sur plusieurs cibles', 'Peut être fun et efficace en donjon'],
    moins: ['Armure en maille, pas en plaques', 'Pas de vraie provocation', 'Inconnue totale pour le niveau 60'] },
]

const HEALERS: TierSpec[] = [
  { id: 'holy', c: 'pretre', n: 'Sacré', ic: 'spell_holy_guardianspirit', t: 'S', r: 'heal', m: 'S', a: 'S', p: 'S',
    why: "S dans toutes les sources. Le prêtre a la boîte à outils la plus variée et la plus sûre pour soigner seul un groupe. En donjon, le pré-soin avec Mot de pouvoir : Bouclier et Rénovation permet d'enchaîner les packs, et Prière de soins (Prayer of Mending) brille quand tout le groupe prend des dégâts.",
    plus: ['Meilleur débit de soin brut', 'Buffs de groupe (Robustesse, Esprit divin, Protection contre l\'Ombre) et Dissipation', 'Soins rapides sur un allié te soigne aussi de 50 %', 'Litany of Light rend du mana quand on alterne les sorts'],
    moins: ['Très statique', 'Moins d\'utilité de groupe qu\'un paladin ou des totems'] },
  { id: 'rdruid', c: 'druide', n: 'Restauration', ic: 'spell_nature_healingtouch', t: 'S', r: 'heal', m: 'S', a: 'S', p: 'S',
    why: "S partout, juste derrière le prêtre. Les soins sur la durée (Récupération, Rétablissement) prolongent les barres de vie et coûtent peu de mana même en enchaînant, et les HoT peuvent désormais critiquer. Prompte guérison et Rapidité de la nature servent de boutons panique.",
    plus: ['Soin de tank et de zone en même temps', 'HoT très économes, Bloom rend de la valeur quand ils expirent', 'Renaissance + rez hors combat (nouveau)', 'Innervation, Marque du fauve, dissipe malédictions et poisons'],
    moins: ['Toucher guérisseur faible pour le soin ciblé', 'Difficile de rattraper un pic de dégâts imprévu', 'Pas de dissipation de la magie'] },
  { id: 'rsham', c: 'chaman', n: 'Restauration', ic: 'spell_nature_magicimmunity', t: 'A', r: 'heal', m: 'A', a: 'B', p: 'A',
    why: "Un excellent soutien grâce aux totems. Salve de guérison touche le tank et les mêlées autour, et Remous (Riptide) la renforce de 25 %. Le guide donjon de Mobalytics le voit au niveau S dans un groupe orienté mêlée qui se place bien, mais plus fragile quand il faut rattraper une situation.",
    plus: ['Totems utiles à tout le groupe', 'Interruption à distance (Horion de terre)', 'Totem de vague de mana pour le groupe'],
    moins: ['Dépend de la composition et du placement', 'Pic de soin inférieur au prêtre et au druide', 'Tient moins bien sur le mana'] },
  { id: 'disc', c: 'pretre', n: 'Discipline', ic: 'spell_holy_powerwordshield', t: 'A', r: 'heal', m: 'S', a: 'B', p: 'B',
    why: "B dans les classements raid, mais remonte en donjon : Mobalytics classe le prêtre (Sacré et Discipline) S en 5 joueurs. Mot de pouvoir : Bouclier protège instantanément le tank, Pénitence le soigne vite, et Dark Inspiration améliore la régénération de mana du groupe.",
    plus: ['Excellent soin de tank', 'Prévention des dégâts avec les boucliers', 'Infusion de puissance pour un DPS lanceur'],
    moins: ['Moins bon que Sacré quand plusieurs joueurs saignent', 'Pénitence est canalisée : il faut rester immobile', 'Talent ultime décevant'] },
  { id: 'hpal', c: 'paladin', n: 'Sacré', ic: 'spell_holy_holybolt', t: 'B', r: 'heal', m: 'C', a: 'B', p: 'C',
    why: "Fortement relevé par le réglage du 15 décembre : Horion sacré (Holy Shock) soigne deux fois plus de base, le bonus de Serment de lumière (Oath of Light) sur Horion sacré et Éclair lumineux (Flash of Light) grimpe et ne coûte plus de mana, et l'Illumination rend 70 % du coût des sorts. Il gagne à la fois du soin et de l'endurance sur les packs enchaînés ; les classements n'ont pas encore été mis à jour, d'où une montée prudente en B.",
    plus: ['Horion sacré et Éclair lumineux nettement plus forts', 'Bien meilleure tenue du mana (Illumination, Serment de lumière gratuit)', 'Bénédictions, Épuration et Bénédiction de liberté'],
    moins: ['Toujours moins de soin de groupe que le prêtre ou le druide', 'Light\'s Vigil demande de la préparation', 'Effet réel des renforcements encore à confirmer'] },
]

export interface RoleTab {
  key: 'dps' | 'tanks' | 'soigneurs'
  label: string
  list: TierSpec[]
  filter?: boolean
  sourceLabels: [string, string, string]
  sub: string
  sources: { label: string; href: string }[]
  sourcesNote?: string
}

export const ROLE_TABS: RoleTab[] = [
  {
    key: 'dps', label: 'DPS', list: DPS, filter: true,
    sourceLabels: ['Mobalytics', 'Moy. Axeetech', 'Playhub'],
    sub: "Synthèse de trois classements publiés depuis la sortie, repondérée pour les donjons : le dégât de zone et la cleave pèsent plus que la mono-cible. Touche une spé pour voir pourquoi elle est là.",
    sources: [
      { label: 'Mobalytics (1er nov.)', href: 'https://mobalytics.gg/wow-forever/tier-lists/dps-tier-list-progress' },
      { label: 'Axeetech, moyenne Mobalytics + wow.gg (8 déc.)', href: 'https://axeetech.com/wow-forever-dps-healer-tank-tier-list/' },
      { label: 'Playhub (31 oct.)', href: 'https://playhub.com/blog/wow-forever/dps-tier-list-899236' },
    ],
    sourcesNote: 'Les deux premiers mesurent surtout le raid, Playhub la mono-cible ; le classement donjon en est une adaptation.',
  },
  {
    key: 'tanks', label: 'Tanks', list: TANKS,
    sourceLabels: ['Mobalytics', 'Moy. Axeetech', 'Playhub'],
    sub: "Trois tanks de vrai et une curiosité chaman. En donjon, on regarde surtout la menace sur plusieurs cibles, la gestion des lanceurs et la facilité à enchaîner les packs.",
    sources: [
      { label: 'Mobalytics', href: 'https://mobalytics.gg/wow-forever/tier-lists/tanking' },
      { label: 'Axeetech, moyenne Mobalytics + wow.gg (8 déc.)', href: 'https://axeetech.com/wow-forever-dps-healer-tank-tier-list/' },
      { label: 'Playhub (4 nov.)', href: 'https://playhub.com/blog/wow-forever/tank-tier-list-976864' },
    ],
    sourcesNote: '« — » : la source ne classe pas cette spé.',
  },
  {
    key: 'soigneurs', label: 'Soigneurs', list: HEALERS,
    sourceLabels: ['Mobalytics donjon', 'Moy. Axeetech', 'Playhub'],
    sub: "Tous les soigneurs peuvent faire les donjons. Ici, la colonne Mobalytics vient d'une liste spécifique aux donjons, ce qui fait remonter la Discipline par rapport aux classements raid.",
    sources: [
      { label: 'Mobalytics, liste donjons (25 oct.)', href: 'https://mobalytics.gg/wow-forever/profile/doublezug/tier-lists/healer-tier-list' },
      { label: 'liste générale (1er nov.)', href: 'https://mobalytics.gg/wow-forever/tier-lists/healing-tier-list-progress' },
      { label: 'Axeetech (8 déc.)', href: 'https://axeetech.com/wow-forever-dps-healer-tank-tier-list/' },
      { label: 'Playhub (4 nov.)', href: 'https://playhub.com/blog/wow-forever/healer-tier-list-483740' },
    ],
  },
]
