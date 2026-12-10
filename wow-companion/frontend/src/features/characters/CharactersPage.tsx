export default function CharactersPage() {
  return (
    <>
      <h1>Mes personnages</h1>
      <p className="sub">Étape 3 : consulter le stuff, les talents et les stats de tes personnages via le backend.</p>
      <div className="panel">
        <p>Piste retenue : l'armurerie officielle WoW Forever de Blizzard (recherche par prénom-nom) que les sites tiers exploitent, interrogée côté serveur. La connexion Battle.net (OAuth) servira à lister automatiquement tes personnages.</p>
      </div>
    </>
  )
}
