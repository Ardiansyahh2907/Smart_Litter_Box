
import { useCallback, useEffect, useState } from 'react'

import {
  History,
  Footprints,
  Clock3,
  CheckCircle2,
  RefreshCw,
  CalendarDays
} from 'lucide-react'

import { supabase } from '../lib/supabase'

function formatTime(value) {
  if (!value) return '-'

  return new Date(value).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta'
  })
}

function formatDate(value) {
  if (!value) return '-'

  return new Date(value).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta'
  })
}

function formatDuration(seconds) {
  if (seconds === null || seconds === undefined) {
    return 'Berlangsung'
  }

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  if (minutes === 0) return `${remainingSeconds} detik`

  return `${minutes} menit ${remainingSeconds} detik`
}

function HistoryPage() {
  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchVisits = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true)

    const { data, error: fetchError } = await supabase
      .from('visits')
      .select('id, entered_at, exited_at, duration_seconds')
      .order('entered_at', { ascending: false })
      .limit(100)

    if (fetchError) {
      setError(fetchError.message)
    } else {
      setVisits(data || [])
      setError('')
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    async function loadVisits() {
      const { data, error: fetchError } = await supabase
        .from('visits')
        .select('id, entered_at, exited_at, duration_seconds')
        .order('entered_at', { ascending: false })
        .limit(100)

      if (!active) return

      if (fetchError) {
        setError(fetchError.message)
      } else {
        setVisits(data || [])
        setError('')
      }

      setLoading(false)
    }

    loadVisits()

    const interval = setInterval(loadVisits, 5000)

    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Jakarta'
  })

  const todayVisits = visits.filter((visit) => {
    return new Date(visit.entered_at).toLocaleDateString('en-CA', {
      timeZone: 'Asia/Jakarta'
    }) === today
  })

  const completedVisits = todayVisits.filter(
    (visit) => visit.duration_seconds !== null
  )

  const averageDuration = completedVisits.length
    ? Math.round(
        completedVisits.reduce(
          (total, visit) => total + visit.duration_seconds,
          0
        ) / completedVisits.length
      )
    : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Riwayat Kunjungan
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Catatan aktivitas kunjungan kucing pada Smart Litter Box.
          </p>
        </div>

        <button
          onClick={() => fetchVisits(true)}
          disabled={loading}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium transition"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Perbarui Data
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm">
          Gagal mengambil data: {error}
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-slate-500">Kunjungan Hari Ini</p>
              <h2 className="text-2xl font-bold text-slate-800 mt-2">
                {todayVisits.length}
              </h2>
            </div>

            <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
              <Footprints size={23} />
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-4">
            Total kunjungan tercatat hari ini
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-slate-500">Durasi Rata-rata</p>
              <h2 className="text-2xl font-bold text-slate-800 mt-2">
                {Math.floor(averageDuration / 60)} menit
              </h2>
            </div>

            <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
              <Clock3 size={23} />
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-4">
            Berdasarkan kunjungan yang selesai hari ini
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-slate-500">Kunjungan Selesai</p>
              <h2 className="text-2xl font-bold text-slate-800 mt-2">
                {completedVisits.length}
              </h2>
            </div>

            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-xl">
              <CheckCircle2 size={23} />
            </div>
          </div>

          <p className="text-xs text-slate-400 mt-4">
            Kunjungan dengan waktu keluar tercatat
          </p>
        </div>
      </section>

      <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <History className="text-emerald-500" size={21} />
            <h2 className="font-bold text-slate-800">
              Daftar Riwayat
            </h2>
          </div>

          <p className="text-sm text-slate-400 mt-1">
            Maksimal 100 catatan kunjungan terbaru.
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-400">
            Mengambil data riwayat...
          </div>
        ) : visits.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
              <CalendarDays size={26} />
            </div>

            <h3 className="font-semibold text-slate-700 mt-4">
              Belum Ada Riwayat
            </h3>

            <p className="text-sm text-slate-400 mt-2">
              Riwayat kunjungan akan muncul setelah sistem mencatat aktivitas kunjungan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-6 py-4 font-medium">No.</th>
                  <th className="px-6 py-4 font-medium">Tanggal</th>
                  <th className="px-6 py-4 font-medium">Waktu Masuk</th>
                  <th className="px-6 py-4 font-medium">Waktu Keluar</th>
                  <th className="px-6 py-4 font-medium">Durasi</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {visits.map((visit, index) => (
                  <tr key={visit.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-slate-500">
                      {index + 1}
                    </td>

                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                      {formatDate(visit.entered_at)}
                    </td>

                    <td className="px-6 py-4 font-medium text-slate-700 whitespace-nowrap">
                      {formatTime(visit.entered_at)}
                    </td>

                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                      {formatTime(visit.exited_at)}
                    </td>

                    <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                      {formatDuration(visit.duration_seconds)}
                    </td>

                    <td className="px-6 py-4">
                      {visit.exited_at ? (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-xs font-medium">
                          <CheckCircle2 size={13} />
                          Selesai
                        </span>
                      ) : (
                        <span className="bg-amber-50 text-amber-600 px-3 py-1 rounded-full text-xs font-medium">
                          Berlangsung
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default HistoryPage
