import { Bell, Wifi, CalendarDays } from 'lucide-react'

function Header() {
  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  return (
    <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">
          Dashboard Overview
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Monitoring aktivitas dan kondisi Smart Litter Box.
        </p>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <CalendarDays size={17} />
          {today}
        </div>

        <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl shadow-sm">
          <span className="w-2 h-2 bg-emerald-500 rounded-full"></span>
          <span className="text-sm font-medium text-slate-700">
            ESP32 Offline
          </span>
        </div>

        <button className="p-2 bg-white rounded-xl shadow-sm text-slate-600">
          <Bell size={19} />
        </button>
      </div>
    </header>
  )
}

export default Header
