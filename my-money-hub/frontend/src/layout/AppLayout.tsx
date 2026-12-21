import { NavLink, Outlet } from 'react-router-dom'

const SECTIONS = [
  { to: '/', label: "Vue d'ensemble", end: true },
  { to: '/transactions', label: 'Transactions', end: false },
  { to: '/comptes', label: 'Comptes & banques', end: false },
]

/** Side navigation (UX study, track B): stacks above the content on narrow screens. */
export default function AppLayout() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-mh-dark md:grid md:grid-cols-[13rem_minmax(0,1fr)]">
      <aside className="border-b md:border-b-0 md:border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-mh-dark-secondary md:min-h-screen">
        <div className="px-4 pt-4 pb-2 md:pt-6 md:pb-4 text-lg font-black text-mh-primary">My Money Hub</div>
        <nav aria-label="Sections" className="flex md:flex-col gap-1 px-2 pb-2 overflow-x-auto">
          {SECTIONS.map((section) => (
            <NavLink
              key={section.to}
              to={section.to}
              end={section.end}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-2 text-sm min-h-[44px] flex items-center ${
                  isActive
                    ? 'bg-teal-50 text-mh-primary font-semibold dark:bg-teal-950'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                }`
              }
            >
              {section.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0">
        <Outlet />
      </main>
    </div>
  )
}
