import { useEffect, useState } from 'react'
import { Weight, Activity, TrendingUp, Clock3, Menu } from 'lucide-react'

import { supabase } from './lib/supabase'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import StatCard from './components/StatCard'
import WeightChart from './components/WeightChart'
import Monitoring from './pages/Monitoring'
import HistoryPage from './pages/History'

function Dashboard() {
  const [stats, setStats] = useState({
    weight: null,
    maxWeight: null,
    detected: false,
    deviceOnline: false,
    lastUpdate: null
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchDashboardData() {
      const { data, error: fetchError } = await supabase
        .from('sensor_readings')
        .select('weight_grams, detected, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(50)

      if (!active) return

      if (fetchError) {
        setError(fetchError.message)
        setLoading(false)
        return
      }

      const readings = data || []
      const latest = readings[0]

      if (!latest) {
        setStats({
          weight: null,
          maxWeight: null,
          detected: false,
          deviceOnline: false,
          lastUpdate: null
        })
        setLoading(false)
        setError('')
        return
      }

      const lastUpdate = new Date(latest.recorded_at)
      const deviceOnline = Date.now() - lastUpdate.getTime() <= 45000

      const validWeights = readings
        .map(item => Number(item.weight_grams))
        .filter(value => Number.isFinite(value) && value >= 0)

      setStats({
        weight: Number(latest.weight_grams),
        maxWeight: validWeights.length
          ? Math.max(...validWeights)
          : null,
        detected: latest.detected,
        deviceOnline,
        lastUpdate
      })

      setError('')
      setLoading(false)
    }

    fetchDashboardData()

    const interval = setInterval(fetchDashboardData, 5000)

    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  function formatTime(date) {
    if (!date) return '—'

    return date.toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  return (
    <>
      <Header />

      <div className="flex justify-end mb-4">
        <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium ${
          stats.deviceOnline
            ? 'bg-emerald-50 text-emerald-600'
            : 'bg-red-50 text-red-600'
        }`}>
          <span className={`w-2 h-2 rounded-full ${
            stats.deviceOnline ? 'bg-emerald-500' : 'bg-red-500'
          }`} />
          ESP32 {stats.deviceOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      {error && (
        <div className="mb-5 p-4 rounded-xl bg-red-50 text-red-600 text-sm">
          Gagal mengambil data dashboard: {error}
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="Berat Material"
          value={
            loading
              ? '...'
              : stats.weight !== null
                ? stats.weight.toFixed(2)
                : '—'
          }
          unit="gram"
          description="Pembacaan berat terakhir"
          icon={Weight}
          color="bg-emerald-100 text-emerald-600"
        />

        <StatCard
          title="Berat Maksimum"
          value={
            loading
              ? '...'
              : stats.maxWeight !== null
                ? stats.maxWeight.toFixed(2)
                : '—'
          }
          unit="gram"
          description="Nilai tertinggi dari 50 data terbaru"
          icon={TrendingUp}
          color="bg-blue-100 text-blue-600"
        />

        <StatCard
          title="Deteksi Objek"
          value={
            loading
              ? '...'
              : stats.detected
                ? 'Terdeteksi'
                : 'Tidak terdeteksi'
          }
          unit=""
          description="Berdasarkan sensor ultrasonik"
          icon={Activity}
          color="bg-amber-100 text-amber-600"
        />

        <StatCard
          title="Pembacaan Terakhir"
          value={loading ? '...' : formatTime(stats.lastUpdate)}
          unit=""
          description="Waktu data diterima"
          icon={Clock3}
          color="bg-purple-100 text-purple-600"
        />
      </section>

      <section className="mt-6">
        <WeightChart />
      </section>
    </>
  )
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activePage, setActivePage] = useState('dashboard')

  function renderPage() {
    switch (activePage) {
      case 'monitoring':
        return <Monitoring />
      case 'history':
        return <HistoryPage />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activePage={activePage}
        onNavigate={setActivePage}
      />

      <main className="flex-1 min-w-0 w-full p-4 sm:p-6 lg:p-8">
        <button
          onClick={() => setSidebarOpen(true)}
          className="md:hidden mb-5 p-2 bg-white rounded-lg shadow-sm text-slate-700"
        >
          <Menu size={22} />
        </button>

        {renderPage()}
      </main>
    </div>
  )
}

export default App
