import {
  LayoutDashboard,
  Activity,
  History,
  Settings,
  Cat,
  PawPrint,
  X
} from 'lucide-react'

function Sidebar({ isOpen, onClose, activePage, onNavigate }) {
  const menuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' },
    { label: 'Monitoring', icon: Activity, page: 'monitoring' },
    { label: 'Riwayat', icon: History, page: 'history' },
    { label: 'Pengaturan', icon: Settings, page: 'settings' }
  ]

  function handleNavigation(page) {
    onNavigate(page)
    onClose()
  }

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}

      <aside
        className={`
          fixed md:sticky top-0 left-0 z-50
          w-64 h-screen shrink-0
          bg-slate-950 text-white p-6 flex flex-col
          transform transition-transform duration-300
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0
        `}
      >
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500 p-2 rounded-xl">
              <Cat size={24} />
            </div>

            <div>
              <h1 className="font-bold text-lg">Smart Litter</h1>
              <p className="text-xs text-slate-400">IoT Monitoring</p>
            </div>
          </div>

          <button onClick={onClose} className="md:hidden text-slate-400">
            <X size={22} />
          </button>
        </div>

        <p className="text-xs text-slate-500 font-semibold mb-4">
          MAIN MENU
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon
            const active = activePage === item.page

            return (
              <button
                key={item.page}
                onClick={() => handleNavigation(item.page)}
                className={`
                  w-full flex items-center gap-3 p-3 rounded-xl transition
                  ${
                    active
                      ? 'bg-emerald-500 text-white'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }
                `}
              >
                <Icon size={20} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="mt-auto bg-slate-900 rounded-xl p-4">
          <div className="flex items-center gap-2 text-emerald-400 mb-2">
            <PawPrint size={18} />
            <span className="text-sm font-semibold">Smart Pet Care</span>
          </div>

          <p className="text-xs text-slate-400">
            Monitoring kesehatan dan aktivitas kucing.
          </p>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
