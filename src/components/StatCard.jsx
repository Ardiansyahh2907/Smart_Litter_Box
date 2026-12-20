function StatCard({ title, value, unit, description, icon: Icon, color }) {
  return (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <div className="flex items-baseline gap-1 mt-2">
            <h2 className="text-3xl font-bold text-slate-800">
              {value}
            </h2>
            <span className="text-sm text-slate-500">{unit}</span>
          </div>
        </div>

        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={24} />
        </div>
      </div>

      <p className="text-xs text-slate-400 mt-4">
        {description}
      </p>
    </div>
  )
}

export default StatCard
