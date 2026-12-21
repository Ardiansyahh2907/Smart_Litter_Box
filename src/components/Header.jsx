import { CalendarDays, Wifi, WifiOff } from 'lucide-react'

function Header({ title, subtitle, deviceOnline, version = 'V.1.0' }) {
  const today = new Date().toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })

  return (
    <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <CalendarDays size={17} />
          {today}
        </div>
        <div className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ${deviceOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
          {deviceOnline ? <Wifi size={15} /> : <WifiOff size={15} />}
          ESP32 {deviceOnline ? 'Online' : 'Offline'}
        </div>
        <span className="rounded-lg bg-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600">{version}</span>
      </div>
    </header>
  )
}

export default Header
