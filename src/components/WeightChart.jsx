import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Activity } from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

const POLL_INTERVAL = 5000

function WeightChart() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchWeightData() {
      const { data: readings, error: queryError } = await supabase
        .from('sensor_readings')
        .select('id, weight_grams, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(50)

      if (!active) return

      if (queryError) {
        setError(queryError.message)
      } else {
        setData((readings || []).reverse().map((item) => ({
          id: item.id,
          time: new Date(item.recorded_at).toLocaleTimeString('id-ID', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
          }),
          fullTime: new Date(item.recorded_at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
          weight: Number(item.weight_grams)
        })))
        setError('')
      }
      setLoading(false)
    }

    fetchWeightData()
    const interval = setInterval(fetchWeightData, POLL_INTERVAL)
    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Grafik Berat Maksimum</h2>
          <p className="mt-1 text-sm text-slate-400">Maksimum pembacaan Load Cell pada setiap periode penyimpanan.</p>
        </div>
        <Activity className="text-emerald-500" size={22} />
      </div>
      <div className="h-72 w-full">
        {loading ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">Mengambil data dari Supabase...</div>
        ) : error ? (
          <div className="flex h-full items-center justify-center text-sm text-red-500">Gagal mengambil data: {error}</div>
        ) : data.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-slate-400">
            Belum ada data sensor.
            <span className="text-xs">Data akan muncul setelah ESP32 berhasil mengirim pembacaan.</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 12, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="time" tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
              <YAxis
                tick={{ fill: '#64748B', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={76}
                tickFormatter={(value) => `${Number(value).toLocaleString('id-ID')} g`}
              />
              <Tooltip
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime || ''}
                formatter={(value) => [`${Number(value).toLocaleString('id-ID', { maximumFractionDigits: 2 })} gram`, 'Berat maksimum']}
                contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0' }}
              />
              <Line type="monotone" dataKey="weight" name="Berat maksimum" stroke="#10B981" strokeWidth={2.5} dot={{ fill: '#10B981', r: 3 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

export default WeightChart
