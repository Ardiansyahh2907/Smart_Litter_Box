import { LayoutDashboard, Activity, History, BrainCircuit, Cat, X, PawPrint } from 'lucide-react'

function Sidebar({ isOpen, onClose, activePage, onNavigate }) {
  const menuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' },
    { label: 'Monitoring', icon: Activity, page: 'monitoring' },
    { label: 'Riwayat Berat', icon: History, page: 'history' },
    { label: 'AI Dashboard', icon: BrainCircuit, page: 'ai' }
  ]

  function handleNavigation(page) {
    onNavigate(page)
    onClose()
  }

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
        />
      )}
      <aside className={`fixed left-0 top-0 z-50 flex h-screen w-64 shrink-0 flex-col bg-slate-950 p-6 text-white transition-transform duration-300 md:sticky md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500 p-2"><Cat size={24} /></div>
            <div>
              <h1 className="text-lg font-bold">Smart Litter</h1>
              <p className="text-xs text-slate-400">IoT Monitoring</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 md:hidden" aria-label="Tutup menu"><X size={22} /></button>
        </div>

        <p className="mb-4 text-xs font-semibold text-slate-500">MAIN MENU</p>
        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon
            const active = activePage === item.page
            return (
              <button
                key={item.page}
                onClick={() => handleNavigation(item.page)}
                className={`flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${active ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
              >
                <Icon size={20} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="mt-auto rounded-xl bg-slate-900 p-4">
          <div className="mb-2 flex items-center gap-2 text-emerald-400">
            <PawPrint size={18} />
            <span className="text-sm font-semibold">Smart Litter Box</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-400">
            Sistem pemantauan berat dan deteksi objek berbasis IoT.
          </p>
          <div className="mt-4 border-t border-slate-800 pt-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Versi aplikasi</span>
              <span className="font-semibold text-emerald-400">V.1.0</span>
            </div>
            <p className="mt-1 text-[10px] text-slate-600">Initial Release · 2026</p>
          </div>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
