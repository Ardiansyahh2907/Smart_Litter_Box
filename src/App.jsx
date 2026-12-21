import { useEffect, useState } from 'react'
import { Menu } from 'lucide-react'
import { supabase } from './lib/supabase'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import StatCard from './components/StatCard'
import WeightChart from './components/WeightChart'
import Monitoring from './pages/Monitoring'
import HistoryPage from './pages/History'
import AIDashboard from './pages/AIDashboard'

const POLL_INTERVAL = 5000
const DEVICE_OFFLINE_AFTER = 45000

function Dashboard() {
  const [latestReading, setLatestReading] = useState(null)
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

      if (queryError) {
        setError(queryError.message)
      } else {
        setLatestReading(data)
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

  const lastUpdate = latestReading?.recorded_at
    ? new Date(latestReading.recorded_at)
    : null
  const age = lastUpdate ? now - lastUpdate.getTime() : null
  const deviceOnline = age !== null && age >= 0 && age <= DEVICE_OFFLINE_AFTER

  return (
    <>
      <Header
        title="Dashboard Overview"
        subtitle="Monitoring berat maksimum dan kondisi Smart Litter Box."
        deviceOnline={deviceOnline}
        version="V.1.0"
      />

      {error && (
        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          Gagal mengambil data dari Supabase: {error}
        </div>
      )}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Berat Maksimum"
          value={loading ? '...' : latestReading ? Number(latestReading.weight_grams).toFixed(2) : '—'}
          unit="gram"
          description="Nilai maksimum pada periode terakhir"
          iconName="weight"
          tone="green"
        />
        <StatCard
          title="Deteksi Ultrasonik"
          value={loading ? '...' : latestReading ? (latestReading.detected ? 'Objek terdeteksi' : 'Tidak terdeteksi') : 'Belum ada data'}
          unit=""
          description="Status HC-SR04 terakhir"
          iconName="radar"
          tone="blue"
        />
        <StatCard
          title="Status ESP32"
          value={loading ? 'Memuat...' : deviceOnline ? 'Online' : 'Offline'}
          unit=""
          description="Berdasarkan waktu data terakhir"
          iconName="wifi"
          tone={deviceOnline ? 'green' : 'red'}
        />
        <StatCard
          title="Pembaruan Terakhir"
          value={loading ? '...' : lastUpdate ? lastUpdate.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '—'}
          unit=""
          description={lastUpdate ? `Diterima ${Math.max(0, Math.floor((now - lastUpdate.getTime()) / 1000))} detik lalu` : 'Menunggu data ESP32'}
          iconName="clock"
          tone="amber"
        />
      </section>

      <section className="mt-6">
        <WeightChart />
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800">Status Pembacaan</h2>
          <p className="mt-1 text-sm text-slate-400">Data sensor terakhir yang diterima Supabase.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <span className={`rounded-full px-3 py-2 text-sm font-medium ${latestReading?.detected ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
              HC-SR04: {latestReading ? (latestReading.detected ? 'Objek terdeteksi' : 'Tidak terdeteksi') : 'Menunggu data'}
            </span>
            <span className={`rounded-full px-3 py-2 text-sm font-medium ${deviceOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'}`}>
              ESP32: {deviceOnline ? 'Online' : 'Offline'}
            </span>
          </div>
          <p className="mt-5 text-sm text-slate-500">
            {latestReading
              ? `Catatan terakhir tersimpan pada ${lastUpdate.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}.`
              : 'Belum ada catatan sensor. Nyalakan ESP32 dan pastikan pengiriman ke Supabase berhasil.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800">Informasi Sistem</h2>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Perangkat</span>
              <span className="font-medium text-slate-700">ESP32</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Sensor berat</span>
              <span className="font-medium text-slate-700">Load Cell + HX711</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Sensor jarak</span>
              <span className="font-medium text-slate-700">HC-SR04</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Interval penyimpanan</span>
              <span className="font-medium text-slate-700">20 detik (dari firmware)</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Pemeriksaan dashboard</span>
              <span className="font-medium text-slate-700">Setiap 5 detik</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-500">Pemeriksaan terakhir</span>
              <span className="font-medium text-slate-700">
                {lastChecked ? lastChecked.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }) : '—'}
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activePage, setActivePage] = useState('dashboard')

  function renderPage() {
    if (activePage === 'monitoring') return <Monitoring />
    if (activePage === 'history') return <HistoryPage />
    if (activePage === 'ai') return <AIDashboard />
    return <Dashboard />
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activePage={activePage}
        onNavigate={setActivePage}
      />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <button
          onClick={() => setSidebarOpen(true)}
          className="mb-5 rounded-lg bg-white p-2 text-slate-700 shadow-sm md:hidden"
          aria-label="Buka menu"
        >
          <Menu size={22} />
        </button>
        {renderPage()}
      </main>
    </div>
  )
}

export default App
