import { useEffect, useState } from 'react'
import { Activity, AlertCircle, Clock3, Radar, RefreshCw, Wifi, WifiOff, Weight } from 'lucide-react'
import { supabase } from '../lib/supabase'

const POLL_INTERVAL = 5000
const DEVICE_OFFLINE_AFTER = 45000

function formatDateTime(value) {
  if (!value) return 'Belum tersedia'
  return new Date(value).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'medium'
  })
}

function Monitoring() {
  const [reading, setReading] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastChecked, setLastChecked] = useState(null)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    let active = true

    async function fetchLatestReading() {
      const { data, error: queryError } = await supabase
        .from('sensor_readings')
        .select('id, weight_grams, detected, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!active) return
      if (queryError) setError(queryError.message)
      else {
        setReading(data)
        setError('')
      }
      setLastChecked(new Date())
      setLoading(false)
    }

    fetchLatestReading()
    const poll = setInterval(fetchLatestReading, POLL_INTERVAL)
    const clock = setInterval(() => setNow(Date.now()), 1000)

    return () => {
      active = false
      clearInterval(poll)
      clearInterval(clock)
    }
  }, [])

  const lastUpdate = reading?.recorded_at ? new Date(reading.recorded_at) : null
  const age = lastUpdate ? now - lastUpdate.getTime() : null
  const deviceOnline = age !== null && age >= 0 && age <= DEVICE_OFFLINE_AFTER

  const cards = [
    {
      title: 'Load Cell + HX711',
      value: loading ? 'Memuat...' : reading ? `${Number(reading.weight_grams).toFixed(2)} gram` : 'Belum ada data',
      detail: 'Berat maksimum pada periode terakhir',
      icon: Weight,
      tone: 'bg-emerald-100 text-emerald-600'
    },
    {
      title: 'HC-SR04',
      value: loading ? 'Memuat...' : reading ? (reading.detected ? 'Objek terdeteksi' : 'Tidak terdeteksi') : 'Belum ada data',
      detail: 'Status berdasarkan ambang jarak firmware',
      icon: Radar,
      tone: 'bg-blue-100 text-blue-600'
    },
    {
      title: 'Status ESP32',
      value: loading ? 'Memuat...' : deviceOnline ? 'Online' : 'Offline',
      detail: 'Dihitung dari waktu data terakhir',
      icon: deviceOnline ? Wifi : WifiOff,
      tone: deviceOnline ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'
    },
    {
      title: 'Data Terakhir Diterima',
      value: loading ? 'Memuat...' : lastUpdate ? lastUpdate.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '—',
      detail: formatDateTime(reading?.recorded_at),
      icon: Clock3,
      tone: 'bg-amber-100 text-amber-600'
    }
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Monitoring Perangkat</h1>
          <p className="mt-1 text-sm text-slate-500">Pantau pembacaan Load Cell, HC-SR04, dan koneksi ESP32.</p>
        </div>
        <span className={`inline-flex items-center gap-2 self-start rounded-xl px-4 py-2 text-sm font-medium ${deviceOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
          {deviceOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
          Perangkat {deviceOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">Gagal mengambil data: {error}</div>}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.title} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm text-slate-500">{card.title}</p>
                  <h2 className="mt-2 break-words text-xl font-bold text-slate-800">{card.value}</h2>
                </div>
                <div className={`shrink-0 rounded-xl p-3 ${card.tone}`}><Icon size={23} /></div>
              </div>
              <p className="mt-4 text-xs text-slate-400">{card.detail}</p>
            </div>
          )
        })}
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <Activity className="text-emerald-500" size={21} />
            <h2 className="font-bold text-slate-800">Status Sensor</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
              <div><p className="font-medium text-slate-700">Load Cell 5 kg</p><p className="mt-1 text-xs text-slate-400">HX711 · Pembacaan berat</p></div>
              <span className={`rounded-full px-3 py-1 text-xs ${reading ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>{reading ? 'Data diterima' : 'Menunggu data'}</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
              <div><p className="font-medium text-slate-700">Ultrasonik HC-SR04</p><p className="mt-1 text-xs text-slate-400">Deteksi berdasarkan jarak</p></div>
              <span className={`rounded-full px-3 py-1 text-xs ${reading ? (reading.detected ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-600') : 'bg-slate-200 text-slate-600'}`}>{reading ? (reading.detected ? 'Objek terdeteksi' : 'Tidak terdeteksi') : 'Menunggu data'}</span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
              <div><p className="font-medium text-slate-700">Koneksi ESP32</p><p className="mt-1 text-xs text-slate-400">Berdasarkan waktu data terakhir</p></div>
              <span className={`rounded-full px-3 py-1 text-xs ${deviceOnline ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>{deviceOnline ? 'Online' : 'Offline'}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-2">
            <AlertCircle className="text-amber-500" size={21} />
            <h2 className="font-bold text-slate-800">Informasi Perangkat</h2>
          </div>
          <div className={`rounded-xl border p-4 ${deviceOnline ? 'border-emerald-100 bg-emerald-50' : 'border-amber-100 bg-amber-50'}`}>
            <h3 className={`font-semibold ${deviceOnline ? 'text-emerald-800' : 'text-amber-800'}`}>{deviceOnline ? 'Data perangkat diterima' : 'Belum ada data terbaru'}</h3>
            <p className={`mt-2 text-sm leading-relaxed ${deviceOnline ? 'text-emerald-700' : 'text-amber-700'}`}>
              {deviceOnline
                ? 'ESP32 mengirimkan data dalam rentang waktu yang diharapkan.'
                : 'Dashboard belum menerima data dalam 45 detik terakhir. Periksa ESP32, Wi-Fi, dan pengiriman ke Supabase.'}
            </p>
          </div>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3"><span className="text-slate-500">Perangkat</span><span className="font-medium text-slate-700">ESP32</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Pembaruan data</span><span className="font-medium text-slate-700">{formatDateTime(reading?.recorded_at)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Pemeriksaan dashboard</span><span className="font-medium text-slate-700">{lastChecked ? lastChecked.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '—'}</span></div>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-slate-400">
        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        Pemeriksaan Supabase setiap 5 detik.
      </div>
    </div>
  )
}

export default Monitoring
