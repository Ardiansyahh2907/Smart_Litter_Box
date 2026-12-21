import { useEffect, useState } from 'react'
import { CalendarDays, History, RefreshCw, Weight } from 'lucide-react'
import { supabase } from '../lib/supabase'

const POLL_INTERVAL = 5000

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })
}

function formatTime(value) {
  if (!value) return '—'
  return new Date(value).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
}

function HistoryPage() {
  const [readings, setReadings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastChecked, setLastChecked] = useState(null)

  useEffect(() => {
    let active = true

    async function fetchHistory() {
      const { data, error: queryError } = await supabase
        .from('sensor_readings')
        .select('id, weight_grams, detected, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(100)

      if (!active) return
      if (queryError) {
        setError(queryError.message)
      } else {
        setReadings(data || [])
        setError('')
      }
      setLastChecked(new Date())
      setLoading(false)
    }

    fetchHistory()
    const interval = setInterval(fetchHistory, POLL_INTERVAL)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  const averageWeight = readings.length
    ? readings.reduce((sum, item) => sum + Number(item.weight_grams), 0) / readings.length
    : null
  const highestWeight = readings.length
    ? Math.max(...readings.map((item) => Number(item.weight_grams)))
    : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Riwayat Berat</h1>
        <p className="mt-1 text-sm text-slate-500">Daftar maksimum pembacaan Load Cell yang tersimpan di Supabase.</p>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Gagal mengambil riwayat: {error}</div>}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><p className="text-sm text-slate-500">Jumlah Catatan</p><History className="text-blue-500" size={22} /></div>
          <h2 className="mt-2 text-2xl font-bold text-slate-800">{loading ? '...' : readings.length}</h2>
          <p className="mt-3 text-xs text-slate-400">Maksimal 100 catatan terbaru</p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><p className="text-sm text-slate-500">Berat Tertinggi</p><Weight className="text-emerald-500" size={22} /></div>
          <h2 className="mt-2 text-2xl font-bold text-slate-800">{loading ? '...' : highestWeight === null ? '—' : `${highestWeight.toFixed(2)} g`}</h2>
          <p className="mt-3 text-xs text-slate-400">Dari catatan yang ditampilkan</p>
        </div>
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><p className="text-sm text-slate-500">Rata-rata Catatan</p><CalendarDays className="text-amber-500" size={22} /></div>
          <h2 className="mt-2 text-2xl font-bold text-slate-800">{loading ? '...' : averageWeight === null ? '—' : `${averageWeight.toFixed(2)} g`}</h2>
          <p className="mt-3 text-xs text-slate-400">Rata-rata 100 catatan terbaru atau kurang</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 p-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2"><History className="text-emerald-500" size={21} /><h2 className="font-bold text-slate-800">Daftar Riwayat Pengukuran</h2></div>
            <p className="mt-1 text-sm text-slate-400">Data diperbarui otomatis setiap 5 detik.</p>
          </div>
          <span className="text-xs text-slate-400">Pemeriksaan: {lastChecked ? formatTime(lastChecked) : '—'}</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400">Mengambil data dari Supabase...</div>
        ) : readings.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400"><CalendarDays size={26} /></div>
            <h3 className="mt-4 font-semibold text-slate-700">Belum Ada Riwayat</h3>
            <p className="mt-2 text-sm text-slate-400">Riwayat akan muncul setelah ESP32 berhasil menyimpan data sensor.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="whitespace-nowrap px-6 py-4 font-medium">No.</th>
                  <th className="whitespace-nowrap px-6 py-4 font-medium">Tanggal</th>
                  <th className="whitespace-nowrap px-6 py-4 font-medium">Waktu</th>
                  <th className="whitespace-nowrap px-6 py-4 font-medium">Berat Maksimum</th>
                  <th className="whitespace-nowrap px-6 py-4 font-medium">Deteksi HC-SR04</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {readings.map((item, index) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-slate-500">{index + 1}</td>
                    <td className="whitespace-nowrap px-6 py-4 text-slate-600">{formatDate(item.recorded_at)}</td>
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-700">{formatTime(item.recorded_at)}</td>
                    <td className="whitespace-nowrap px-6 py-4 font-semibold text-slate-800">{Number(item.weight_grams).toLocaleString('id-ID', { maximumFractionDigits: 2 })} g</td>
                    <td className="px-6 py-4">
                      <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${item.detected ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                        {item.detected ? 'Objek terdeteksi' : 'Tidak terdeteksi'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="flex items-center gap-2 text-xs text-slate-400"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Pembaruan otomatis setiap 5 detik.</div>
    </div>
  )
}

export default HistoryPage
