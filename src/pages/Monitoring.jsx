
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

import {
  Wifi,
  Weight,
  Radio,
  Clock3,
  RefreshCw,
  Activity,
  AlertCircle
} from 'lucide-react'

function formatTime(value) {
  if (!value) return '--:--:--'

  return new Date(value).toLocaleTimeString('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })
}

function Monitoring() {
  const [reading, setReading] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastChecked, setLastChecked] = useState(null)

  useEffect(() => {
    let active = true

    async function fetchMonitoringData() {
      const { data, error: fetchError } = await supabase
        .from('sensor_readings')
        .select('weight_grams, detected, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (!active) return

      if (fetchError) {
        setError(fetchError.message)
      } else {
        setReading(data)
        setError('')
      }

      setLastChecked(new Date())
      setLoading(false)
    }

    fetchMonitoringData()

    const interval = setInterval(fetchMonitoringData, 5000)

    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  const lastUpdate = reading?.recorded_at
    ? new Date(reading.recorded_at)
    : null

  const deviceOnline = lastUpdate
    ? Date.now() - lastUpdate.getTime() <= 45000
    : false

  const sensorCards = [
    {
      title: 'Load Cell 5 kg',
      value: loading
        ? 'Memuat...'
        : reading
          ? `${Number(reading.weight_grams).toFixed(2)} gram`
          : 'Belum ada data',
      description: 'Berat tambahan material',
      icon: Weight,
      color: 'bg-emerald-100 text-emerald-600'
    },
    {
      title: 'Ultrasonic HC-SR04',
      value: 'Belum tersedia',
      description: 'Data jarak belum tersimpan di Supabase',
      icon: Radio,
      color: 'bg-blue-100 text-blue-600'
    },
    {
      title: 'Status ESP32',
      value: loading
        ? 'Memuat...'
        : deviceOnline
          ? 'Online'
          : 'Offline',
      description: 'Berdasarkan data sensor terakhir',
      icon: Wifi,
      color: deviceOnline
        ? 'bg-emerald-100 text-emerald-600'
        : 'bg-red-100 text-red-600'
    },
    {
      title: 'Pembacaan Terakhir',
      value: loading
        ? 'Memuat...'
        : formatTime(reading?.recorded_at),
      description: 'Waktu data diterima',
      icon: Clock3,
      color: 'bg-amber-100 text-amber-600'
    }
  ]

  const sensorStatus = [
    {
      name: 'Load Cell 5 kg',
      detail: 'HX711 · Pengukuran berat',
      status: reading ? 'Data diterima' : 'Menunggu data',
      active: Boolean(reading)
    },
    {
      name: 'Ultrasonic HC-SR04',
      detail: 'Deteksi jarak objek',
      status: 'Menunggu integrasi database',
      active: false
    },
    {
      name: 'ESP32',
      detail: 'WiFi · Supabase',
      status: deviceOnline ? 'Terhubung' : 'Tidak terhubung',
      active: deviceOnline
    }
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Monitoring Perangkat
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Pemantauan Load Cell dan sensor ultrasonik Smart Litter Box.
          </p>
        </div>

        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${
          deviceOnline
            ? 'bg-emerald-50 text-emerald-600'
            : 'bg-red-50 text-red-600'
        }`}>
          <span className={`w-2 h-2 rounded-full ${
            deviceOnline ? 'bg-emerald-500' : 'bg-red-500'
          }`} />
          ESP32 {deviceOnline ? 'Online' : 'Offline'}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 text-red-600 text-sm">
          Gagal mengambil data: {error}
        </div>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {sensorCards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.title}
              className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">{card.title}</p>

                  <h2 className="text-xl font-bold text-slate-800 mt-2">
                    {card.value}
                  </h2>
                </div>

                <div className={`p-3 rounded-xl ${card.color}`}>
                  <Icon size={23} />
                </div>
              </div>

              <p className="text-xs text-slate-400 mt-4">
                {card.description}
              </p>
            </div>
          )
        })}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-5">
            <Activity className="text-emerald-500" size={21} />

            <h2 className="font-bold text-slate-800">
              Status Sensor
            </h2>
          </div>

          <div className="space-y-4">
            {sensorStatus.map((sensor) => (
              <div
                key={sensor.name}
                className="flex items-center justify-between gap-3 p-4 bg-slate-50 rounded-xl"
              >
                <div>
                  <p className="font-medium text-slate-700">
                    {sensor.name}
                  </p>

                  <p className="text-xs text-slate-400 mt-1">
                    {sensor.detail}
                  </p>
                </div>

                <span className={`text-xs px-3 py-1 rounded-full whitespace-nowrap ${
                  sensor.active
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-200 text-slate-600'
                }`}>
                  {sensor.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-2 mb-5">
            <AlertCircle className="text-amber-500" size={21} />

            <h2 className="font-bold text-slate-800">
              Informasi Perangkat
            </h2>
          </div>

          <div className={`rounded-xl p-4 ${
            deviceOnline
              ? 'bg-emerald-50 border border-emerald-100'
              : 'bg-amber-50 border border-amber-100'
          }`}>
            <div className="flex items-start gap-3">
              <AlertCircle className={
                deviceOnline
                  ? 'text-emerald-600 mt-1'
                  : 'text-amber-600 mt-1'
              } size={20} />

              <div>
                <h3 className={`font-semibold ${
                  deviceOnline
                    ? 'text-emerald-800'
                    : 'text-amber-800'
                }`}>
                  {deviceOnline
                    ? 'Data perangkat diterima'
                    : 'Belum ada data terbaru'}
                </h3>

                <p className={`text-sm mt-2 leading-relaxed ${
                  deviceOnline
                    ? 'text-emerald-700'
                    : 'text-amber-700'
                }`}>
                  {deviceOnline
                    ? 'ESP32 mengirimkan data dalam 45 detik terakhir.'
                    : 'Dashboard belum menerima data terbaru. Periksa koneksi WiFi dan ESP32.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Perangkat</span>
              <span className="font-medium text-slate-700">ESP32</span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Koneksi</span>
              <span className={`font-medium ${
                deviceOnline ? 'text-emerald-600' : 'text-red-500'
              }`}>
                {deviceOnline ? 'Online' : 'Offline'}
              </span>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-slate-500">Pembaruan data</span>
              <span className="font-medium text-slate-700">
                {formatTime(reading?.recorded_at)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-2 text-xs text-slate-400">
        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        Pemeriksaan terakhir: {lastChecked
          ? formatTime(lastChecked)
          : 'Belum tersedia'}
        {' · '}Pembaruan otomatis setiap 5 detik.
      </div>
    </div>
  )
}

export default Monitoring
