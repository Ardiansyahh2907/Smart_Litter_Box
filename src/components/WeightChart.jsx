import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

function WeightChart() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function fetchWeightData() {
      const { data: readings, error: fetchError } = await supabase
        .from('sensor_readings')
        .select('weight_grams, recorded_at')
        .order('recorded_at', { ascending: false })
        .limit(50)

      if (!active) return

      if (fetchError) {
        setError(fetchError.message)
        setLoading(false)
        return
      }

      const formattedData = (readings || [])
        .slice()
        .reverse()
        .map((item) => ({
          time: new Date(item.recorded_at).toLocaleTimeString('id-ID', {
            timeZone: 'Asia/Jakarta',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }),
          weight: Number(item.weight_grams)
        }))

      setData(formattedData)
      setError('')
      setLoading(false)
    }

    fetchWeightData()

    const interval = setInterval(fetchWeightData, 5000)

    return () => {
      active = false
      clearInterval(interval)
    }
  }, [])

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-slate-800">
          Grafik Berat Material
        </h2>

        <p className="text-sm text-slate-400 mt-1">
          Riwayat perubahan berat berdasarkan pembacaan Load Cell
        </p>
      </div>

      <div className="h-72 w-full">
        {loading ? (
          <div className="h-full flex items-center justify-center text-slate-400">
            Mengambil data dari Supabase...
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center text-red-500 text-sm">
            Gagal mengambil data: {error}
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-slate-400 text-sm">
            Belum ada data sensor.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#E2E8F0"
              />

              <XAxis
                dataKey="time"
                tick={{ fill: '#64748B', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                unit=" g"
                tick={{ fill: '#64748B', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />

              <Tooltip
                formatter={(value) => [
                  `${Number(value).toFixed(2)} gram`,
                  'Berat'
                ]}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E2E8F0'
                }}
              />

              <Line
                type="monotone"
                dataKey="weight"
                name="Berat"
                stroke="#10B981"
                strokeWidth={3}
                dot={{ fill: '#10B981', r: 4 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

export default WeightChart
