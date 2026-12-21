import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  Cat,
  Clock3,
  Database,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wifi,
  Scale,
  Radar,
  CheckCircle2,
  XCircle,
  BarChart3,
} from 'lucide-react'

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

import { supabase } from '../lib/supabase'

const activityLabels = {
  cat_visit: 'Kunjungan kucing',
  no_activity: 'Tidak ada aktivitas',
  object_detected: 'Objek terdeteksi',
  sensor_noise: 'Gangguan pembacaan sensor',
}

const FEATURE_LABELS = {
  duration_seconds: 'Durasi pengamatan',
  weight_start_grams: 'Berat awal',
  weight_max_grams: 'Berat maksimum',
  weight_end_grams: 'Berat akhir',
  weight_change_grams: 'Perubahan berat',
  weight_std_grams: 'Standar deviasi berat',
  detected_ratio: 'Rasio deteksi',
  detected_count: 'Jumlah deteksi',
}

function formatDate(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function formatTime(value) {
  if (!value) return '—'

  return new Date(value).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function formatNumber(value, digits = 2) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) {
    return '—'
  }

  return Number(value).toLocaleString('id-ID', {
    maximumFractionDigits: digits,
  })
}

function MetricCard({ icon: Icon, title, value, detail, tone = 'green' }) {
  const tones = {
    green: 'bg-emerald-100 text-emerald-700',
    blue: 'bg-blue-100 text-blue-700',
    amber: 'bg-amber-100 text-amber-700',
    slate: 'bg-slate-100 text-slate-600',
    red: 'bg-red-100 text-red-700',
  }

  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-800">{value}</h2>
        </div>

        <div className={`rounded-xl p-3 ${tones[tone] || tones.green}`}>
          <Icon size={23} />
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-400">{detail}</p>
    </article>
  )
}

function InfoItem({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 py-3 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-right text-sm font-semibold text-slate-700">
        {value ?? '—'}
      </span>
    </div>
  )
}

function AIDashboard() {
  const [predictions, setPredictions] = useState([])
  const [sensorReadings, setSensorReadings] = useState([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [predictionError, setPredictionError] = useState('')
  const [sensorError, setSensorError] = useState('')

  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchDashboardData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true)

    const [
      predictionResult,
      sensorResult,
    ] = await Promise.all([
      supabase
        .from('ai_predictions')
        .select(`
          id,
          aktivitas,
          nama_aktivitas,
          tingkat_keyakinan,
          seluruh_probabilitas,
          durasi_pengamatan,
          berat_kotoran_gram,
          created_at,
          window_start,
          window_end,
          source_reading_count,
          sensor_features,
          window_key
        `)
        .order('created_at', { ascending: false })
        .limit(50),

      supabase
        .from('sensor_readings')
        .select(`
          id,
          weight_grams,
          detected,
          distance_cm,
          recorded_at
        `)
        .order('recorded_at', { ascending: false })
        .limit(60),
    ])

    if (predictionResult.error) {
      setPredictionError(predictionResult.error.message)
    } else {
      setPredictions(predictionResult.data || [])
      setPredictionError('')
    }

    if (sensorResult.error) {
      setSensorError(sensorResult.error.message)
    } else {
      setSensorReadings(sensorResult.data || [])
      setSensorError('')
    }

    setLastUpdated(new Date())
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    let active = true

    async function load() {
      const [
        predictionResult,
        sensorResult,
      ] = await Promise.all([
        supabase
          .from('ai_predictions')
          .select(`
            id,
            aktivitas,
            nama_aktivitas,
            tingkat_keyakinan,
            seluruh_probabilitas,
            durasi_pengamatan,
            berat_kotoran_gram,
            created_at,
            window_start,
            window_end,
            source_reading_count,
            sensor_features,
            window_key
          `)
          .order('created_at', { ascending: false })
          .limit(50),

        supabase
          .from('sensor_readings')
          .select(`
            id,
            weight_grams,
            detected,
            distance_cm,
            recorded_at
          `)
          .order('recorded_at', { ascending: false })
          .limit(60),
      ])

      if (!active) return

      if (predictionResult.error) {
        setPredictionError(predictionResult.error.message)
      } else {
        setPredictions(predictionResult.data || [])
        setPredictionError('')
      }

      if (sensorResult.error) {
        setSensorError(sensorResult.error.message)
      } else {
        setSensorReadings(sensorResult.data || [])
        setSensorError('')
      }

      setLastUpdated(new Date())
      setLoading(false)
    }

    load()

    const interval = setInterval(load, 10000)

    const predictionChannel = supabase
      .channel('ai-predictions-dashboard')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ai_predictions',
        },
        load
      )
      .subscribe()

    const sensorChannel = supabase
      .channel('ai-sensor-readings-dashboard')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'sensor_readings',
        },
        load
      )
      .subscribe()

    return () => {
      active = false
      clearInterval(interval)
      supabase.removeChannel(predictionChannel)
      supabase.removeChannel(sensorChannel)
    }
  }, [])

  const latest = predictions[0]
  const latestSensor = sensorReadings[0]

  const probabilities = useMemo(() => {
    return Object.entries(latest?.seluruh_probabilitas || {})
      .map(([name, value]) => ({
        name,
        value: Number(value) || 0,
      }))
      .sort((a, b) => b.value - a.value)
  }, [latest])

  const chartData = useMemo(() => {
    return [...sensorReadings]
      .reverse()
      .map((item) => ({
        time: formatTime(item.recorded_at),
        weight: Number(item.weight_grams) || 0,
        distance: item.distance_cm === null
          ? null
          : Number(item.distance_cm),
        detected: item.detected ? 1 : 0,
      }))
  }, [sensorReadings])

  const averageConfidence = predictions.length
    ? predictions.reduce(
        (sum, item) => sum + (Number(item.tingkat_keyakinan) || 0),
        0
      ) / predictions.length
    : 0

  const catVisits = predictions.filter(
    (item) =>
      item.aktivitas === 'cat_visit' ||
      item.nama_aktivitas === activityLabels.cat_visit
  ).length

  const detectedCount = sensorReadings.filter(
    (item) => item.detected === true
  ).length

  const latestActivity =
    latest?.nama_aktivitas ||
    activityLabels[latest?.aktivitas] ||
    latest?.aktivitas ||
    'Belum ada prediksi'

  const sensorOnline = latestSensor?.recorded_at
    ? Date.now() - new Date(latestSensor.recorded_at).getTime() < 60000
    : false

  const features = latest?.sensor_features || {}

  return (
    <div className="space-y-6">

      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
            Monitoring / Artificial Intelligence
          </p>

          <h1 className="mt-1 text-2xl font-bold text-slate-800">
            AI Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Pemantauan hasil klasifikasi aktivitas menggunakan Random Forest.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchDashboardData(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin' : ''}
          />
          Refresh data
        </button>
      </div>

      {/* ERROR */}
      {(predictionError || sensorError) && (
        <div className="space-y-2 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <div className="flex items-start gap-2">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <div>
              <b>Beberapa data gagal dimuat.</b>

              {predictionError && (
                <p className="mt-1">
                  AI Predictions: {predictionError}
                </p>
              )}

              {sensorError && (
                <p className="mt-1">
                  Sensor Readings: {sensorError}
                </p>
              )}

              <p className="mt-2 text-xs">
                Periksa izin SELECT dan kebijakan RLS pada tabel Supabase.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* METRICS */}
      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={BrainCircuit}
          title="Total prediksi"
          value={loading ? '...' : predictions.length}
          detail="50 prediksi terbaru yang dimuat"
        />

        <MetricCard
          icon={TrendingUp}
          title="Rata-rata keyakinan"
          value={loading ? '...' : `${formatNumber(averageConfidence, 1)}%`}
          detail="Rata-rata confidence prediksi"
          tone="blue"
        />

        <MetricCard
          icon={Cat}
          title="Kunjungan kucing"
          value={loading ? '...' : catVisits}
          detail="Klasifikasi kunjungan pada data yang dimuat"
          tone="amber"
        />

        <MetricCard
          icon={Wifi}
          title="Status sensor"
          value={loading ? '...' : sensorOnline ? 'Online' : 'Offline'}
          detail={
            latestSensor
              ? `Data terakhir ${formatDate(latestSensor.recorded_at)}`
              : 'Belum ada data sensor'
          }
          tone={sensorOnline ? 'green' : 'red'}
        />
      </section>

      {/* LATEST PREDICTION AND PROBABILITIES */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        <article className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Hasil terbaru
              </p>

              <h2 className="mt-1 text-lg font-bold text-slate-800">
                Prediksi aktivitas
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <Sparkles size={13} />
              Random Forest
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Memuat hasil prediksi...
            </div>
          ) : latest ? (
            <>
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
                  <BrainCircuit size={24} />
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Aktivitas terklasifikasi
                  </p>

                  <h3 className="mt-1 font-bold text-slate-800">
                    {latestActivity}
                  </h3>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between text-sm">
                <span className="text-slate-500">
                  Tingkat keyakinan model
                </span>

                <b className="text-slate-800">
                  {formatNumber(latest.tingkat_keyakinan)}%
                </b>
              </div>

              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, Number(latest.tingkat_keyakinan) || 0)
                    )}%`,
                  }}
                />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-5">
                <div>
                  <p className="text-xs text-slate-400">
                    Durasi pengamatan
                  </p>
                  <b className="mt-1 block text-sm text-slate-700">
                    {latest.durasi_pengamatan ?? '—'} detik
                  </b>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Perubahan berat
                  </p>
                  <b className="mt-1 block text-sm text-slate-700">
                    {formatNumber(latest.berat_kotoran_gram)} gram
                  </b>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Jumlah pembacaan sensor
                  </p>
                  <b className="mt-1 block text-sm text-slate-700">
                    {latest.source_reading_count ?? '—'} data
                  </b>
                </div>

                <div>
                  <p className="text-xs text-slate-400">
                    Waktu prediksi
                  </p>
                  <b className="mt-1 block text-sm text-slate-700">
                    {formatDate(latest.created_at)}
                  </b>
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-semibold">Periode pengamatan</p>
                <p className="mt-1">
                  Mulai: {formatDate(latest.window_start)}
                </p>
                <p className="mt-1">
                  Selesai: {formatDate(latest.window_end)}
                </p>
              </div>

              <div className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
                <ShieldAlert size={16} className="mt-0.5 shrink-0" />
                Prediksi merupakan klasifikasi pola sensor, bukan diagnosis
                kesehatan kucing. Model dilatih menggunakan data simulasi
                dan belum tervalidasi untuk penggunaan nyata.
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-sm text-slate-400">
              Belum ada hasil prediksi di tabel ai_predictions.
            </div>
          )}
        </article>

        {/* PROBABILITIES */}
        <article className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Model output
            </p>

            <h2 className="mt-1 text-lg font-bold text-slate-800">
              Distribusi probabilitas
            </h2>
          </div>

          {probabilities.length ? (
            <div className="space-y-5">
              {probabilities.map((item) => (
                <div key={item.name}>
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="text-slate-600">{item.name}</span>
                    <b className="text-slate-800">{item.value}%</b>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{
                        width: `${Math.max(0, Math.min(100, item.value))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-slate-400">
              Probabilitas belum tersedia.
            </div>
          )}

          <div className="mt-7 border-t border-slate-100 pt-4 text-xs text-slate-400">
            <Database size={14} className="mr-1 inline" />
            Menampilkan probabilitas dari prediksi terbaru.
          </div>
        </article>
      </section>

      {/* SENSOR MONITORING */}
      <section className="space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
            Sensor analytics
          </p>

          <h2 className="mt-1 text-xl font-bold text-slate-800">
            Data sensor yang dianalisis
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Pembacaan terbaru dari ESP32 yang tersimpan di Supabase.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <MetricCard
            icon={Scale}
            title="Berat terakhir"
            value={
              latestSensor
                ? `${formatNumber(latestSensor.weight_grams)} g`
                : '—'
            }
            detail="Pembacaan Load Cell + HX711"
          />

          <MetricCard
            icon={Radar}
            title="Jarak terakhir"
            value={
              latestSensor?.distance_cm !== null &&
              latestSensor?.distance_cm !== undefined
                ? `${formatNumber(latestSensor.distance_cm)} cm`
                : '—'
            }
            detail="Pembacaan sensor HC-SR04"
            tone="blue"
          />

          <MetricCard
            icon={Activity}
            title="Objek terdeteksi"
            value={latestSensor
              ? latestSensor.detected
                ? 'Terdeteksi'
                : 'Tidak'
              : '—'}
            detail={`${detectedCount} dari ${sensorReadings.length} data terbaru terdeteksi`}
            tone="amber"
          />
        </div>

        {/* SENSOR CHART */}
        <article className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Sensor history
            </p>

            <h3 className="mt-1 text-lg font-bold text-slate-800">
              Grafik perubahan berat sensor
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Maksimal 60 pembacaan sensor terbaru.
            </p>
          </div>

          {chartData.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 20,
                    left: 5,
                    bottom: 5,
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />

                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    minTickGap={30}
                  />

                  <YAxis
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />

                  <Tooltip />

                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="weight"
                    name="Berat (gram)"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-16 text-center text-sm text-slate-400">
              Belum ada data sensor untuk ditampilkan.
            </div>
          )}
        </article>

        {/* SENSOR TABLE */}
        <article className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-6">
            <h3 className="text-lg font-bold text-slate-800">
              Pembacaan sensor terbaru
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Data mentah yang diterima dari perangkat ESP32.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-semibold">Waktu</th>
                  <th className="px-6 py-3 font-semibold">Berat</th>
                  <th className="px-6 py-3 font-semibold">Jarak</th>
                  <th className="px-6 py-3 font-semibold">Deteksi</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
                {sensorReadings.slice(0, 10).map((item) => (
                  <tr key={item.id}>
                    <td className="whitespace-nowrap px-6 py-4">
                      {formatDate(item.recorded_at)}
                    </td>

                    <td className="px-6 py-4">
                      {formatNumber(item.weight_grams)} gram
                    </td>

                    <td className="px-6 py-4">
                      {item.distance_cm === null
                        ? '—'
                        : `${formatNumber(item.distance_cm)} cm`}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
                          item.detected
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.detected ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}

                        {item.detected ? 'Terdeteksi' : 'Tidak terdeteksi'}
                      </span>
                    </td>
                  </tr>
                ))}

                {!loading && sensorReadings.length === 0 && (
                  <tr>
                    <td
                      colSpan="4"
                      className="px-6 py-12 text-center text-slate-400"
                    >
                      Belum ada pembacaan sensor.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      {/* FEATURES USED BY AI */}
      <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
            <BarChart3 size={22} />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Machine learning input
            </p>

            <h2 className="text-lg font-bold text-slate-800">
              Fitur yang digunakan Random Forest
            </h2>
          </div>
        </div>

        {latest?.sensor_features ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(FEATURE_LABELS).map(([key, label]) => (
                <div
                  key={key}
                  className="rounded-xl bg-slate-50 p-4"
                >
                  <p className="text-xs text-slate-400">{label}</p>

                  <p className="mt-2 text-lg font-bold text-slate-800">
                    {key === 'detected_ratio'
                      ? `${formatNumber(Number(features[key]) * 100, 1)}%`
                      : formatNumber(features[key])}
                    {key.includes('grams') ? ' g' : ''}
                    {key === 'duration_seconds' ? ' detik' : ''}
                    {key === 'detected_count' ? ' kali' : ''}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-5 text-xs text-slate-400">
              Data fitur diambil dari sensor_features pada prediksi terakhir.
            </p>
          </>
        ) : (
          <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-400">
            Data fitur belum tersedia. Data ini akan tampil pada prediksi
            otomatis yang menyimpan sensor_features.
          </div>
        )}
      </section>

      {/* PREDICTION HISTORY */}
      <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Rekaman model
            </p>

            <h2 className="mt-1 text-lg font-bold text-slate-800">
              Riwayat prediksi AI
            </h2>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
            {predictions.length} data
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-6 py-3 font-semibold">Waktu</th>
                <th className="px-6 py-3 font-semibold">Hasil prediksi</th>
                <th className="px-6 py-3 font-semibold">Keyakinan</th>
                <th className="px-6 py-3 font-semibold">Jumlah data</th>
                <th className="px-6 py-3 font-semibold">Durasi</th>
                <th className="px-6 py-3 font-semibold">Perubahan berat</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm text-slate-600">
              {predictions.map((item) => (
                <tr key={item.id}>
                  <td className="whitespace-nowrap px-6 py-4">
                    {formatDate(item.created_at)}
                  </td>

                  <td className="px-6 py-4">
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                      {item.nama_aktivitas ||
                        activityLabels[item.aktivitas] ||
                        item.aktivitas}
                    </span>
                  </td>

                  <td className="px-6 py-4 font-semibold text-slate-700">
                    {formatNumber(item.tingkat_keyakinan)}%
                  </td>

                  <td className="px-6 py-4">
                    {item.source_reading_count ?? '—'}
                  </td>

                  <td className="px-6 py-4">
                    {item.durasi_pengamatan ?? '—'} detik
                  </td>

                  <td className="px-6 py-4">
                    {formatNumber(item.berat_kotoran_gram)} gram
                  </td>
                </tr>
              ))}

              {!loading && predictions.length === 0 && (
                <tr>
                  <td
                    colSpan="6"
                    className="px-6 py-12 text-center text-slate-400"
                  >
                    Belum ada riwayat prediksi AI.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* FOOTER */}
      <div className="flex flex-col gap-2 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2">
          <Clock3 size={14} />
          Pemeriksaan data setiap 10 detik.
        </p>

        <p>
          Pembaruan terakhir: {lastUpdated ? formatDate(lastUpdated) : '—'}
        </p>
      </div>
    </div>
  )
}

export default AIDashboard
