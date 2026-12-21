import { Activity, Clock3, Radar, Wifi, Weight } from 'lucide-react'

const icons = {
  weight: Weight,
  radar: Radar,
  wifi: Wifi,
  clock: Clock3,
  activity: Activity
}

const tones = {
  green: 'bg-emerald-100 text-emerald-600',
  blue: 'bg-blue-100 text-blue-600',
  amber: 'bg-amber-100 text-amber-600',
  red: 'bg-red-100 text-red-600'
}

function StatCard({ title, value, unit, description, iconName = 'activity', tone = 'green' }) {
  const Icon = icons[iconName] || Activity

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-500">{title}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
            <h2 className="break-words text-2xl font-bold text-slate-800">{value}</h2>
            {unit && <span className="text-xs text-slate-500">{unit}</span>}
          </div>
        </div>
        <div className={`shrink-0 rounded-xl p-3 ${tones[tone] || tones.green}`}>
          <Icon size={23} />
        </div>
      </div>
      <p className="mt-4 text-xs text-slate-400">{description}</p>
    </div>
  )
}

export default StatCard
