/** Corner badge of the preview build: fictitious data + the `main` commit it was built from. */
export default function PreviewBadge() {
  const commit = import.meta.env.VITE_PREVIEW_COMMIT?.slice(0, 7)
  const built = import.meta.env.VITE_PREVIEW_BUILT
  return (
    <div
      className="fixed bottom-3 right-3 z-50 rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-900 shadow ring-1 ring-amber-300"
      title={built ? `Construit le ${new Date(built).toLocaleString('fr-FR')}` : undefined}
    >
      Aperçu · données fictives{commit ? ` · main ${commit}` : ''}
    </div>
  )
}
