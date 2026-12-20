import { useEffect, useState } from 'react'
import { Clock3, CheckCircle2, Activity } from 'lucide-react'
import { supabase } from '../lib/supabase'

function formatTime(date) {
  return new Date(date).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function formatDuration(seconds) {
  if (seconds === null || seconds === undefined) {
    return '—'
  }

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${minutes} menit ${remainingSeconds} detik`
}

function VisitHistory() {
  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchVisits() {
      const { data, error } = await supabase
        .from('visits')
        .select('id, entered_at, exited_at, duration_seconds')
        .order('entered_at', { ascending: false })
        .limit(5)

      if (!active) return

      if (error) {
        setError(error.message)
      } else {
        setVisits(data || [])
        setError('')
      }

      setLoading(false)
    }

    fetchVisits()

    const interval = setInterval(fetchVisits, 5000)

    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Riwayat Kunjungan
          </h2>

          <p className="text-sm text-slate-400 mt-1">
            Aktivitas kunjungan kucing
          </p>
        </div>

        <Activity className="text-emerald-500" size={22} />
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">
          Mengambil riwayat kunjungan...
        </div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-red-500">
          Gagal mengambil data: {error}
        </div>
      ) : visits.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          Belum ada riwayat kunjungan.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-xs text-slate-400 border-b border-slate-100">
                <th className="py-3 font-medium">No.</th>
                <th className="py-3 font-medium">Waktu Masuk</th>
                <th className="py-3 font-medium">Durasi</th>
                <th className="py-3 font-medium">Status</th>
              </tr>
            </thead>

            <tbody>
              {visits.map((visit, index) => (
                <tr
                  key={visit.id}
                  className="border-b border-slate-50 last:border-0"
                >
                  <td className="py-4 text-sm text-slate-500">
                    {index + 1}
                  </td>

                  <td className="py-4 text-sm font-medium text-slate-700">
                    <span className="flex items-center gap-2">
                      <Clock3 size={15} className="text-slate-400" />
                      {formatTime(visit.entered_at)}
                    </span>
                  </td>

                  <td className="py-4 text-sm text-slate-600">
                    {formatDuration(visit.duration_seconds)}
                  </td>

                  <td className="py-4">
                    {visit.exited_at ? (
                      <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 px-2 py-1 rounded-full text-xs font-medium">
                        <CheckCircle2 size={13} />
                        Selesai
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-600 px-2 py-1 rounded-full text-xs font-medium">
                        <Activity size={13} />
                        Sedang Berkunjung
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default VisitHistory
