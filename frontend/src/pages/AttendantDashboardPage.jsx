import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { Car, ParkingSquare, TrendingUp, Users, ArrowRight, Clock } from 'lucide-react'
import { format } from 'date-fns'

const StatCard = ({ icon: Icon, label, value, sub, color, to }) => (
  <Link to={to} className="card hover:shadow-md transition-all duration-200 hover:-translate-y-0.5 group">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-3xl font-bold text-gray-900 mt-1">{value ?? '—'}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
    </div>
    <div className="flex items-center gap-1 mt-4 text-xs text-primary-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
      <span>View details</span><ArrowRight size={12} />
    </div>
  </Link>
)

export default function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/reports/dashboard')
      .then(r => setStats(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="spinner w-8 h-8" />
    </div>
  )

  const occupancyPct = stats?.parkings?.totalSpaces
    ? Math.round((stats.parkings.occupiedSpaces / stats.parkings.totalSpaces) * 100)
    : 0

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.firstName} 👋
        </h1>
        <p className="text-gray-500 text-sm mt-1">Here's what's happening at XWZ Parking today.</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={ParkingSquare} label="Total Parkings" value={stats?.parkings?.total}
          sub="Active locations" color="bg-primary-500" to="/parkings" />
        <StatCard icon={Car} label="Currently Parked" value={stats?.entries?.currentlyParked}
          sub={`${stats?.parkings?.availableSpaces ?? 0} spaces available`} color="bg-emerald-500" to="/entries" />
        <StatCard icon={TrendingUp} label="Revenue (30 days)" value={`${(stats?.revenue?.last30Days ?? 0).toLocaleString()} RWF`}
          sub={`${stats?.revenue?.totalExits ?? 0} exits processed`} color="bg-violet-500" to="/reports" />
        <StatCard icon={Users} label="Total Entries" value={stats?.entries?.total}
          sub="All time" color="bg-orange-500" to="/entries" />
      </div>

      {/* Occupancy bar */}
      <div className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900">Overall Occupancy</h2>
          <span className="text-sm font-bold text-gray-700">{occupancyPct}%</span>
        </div>
        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              occupancyPct > 80 ? 'bg-red-500' : occupancyPct > 50 ? 'bg-yellow-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${occupancyPct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-2">
          <span>{stats?.parkings?.occupiedSpaces ?? 0} occupied</span>
          <span>{stats?.parkings?.availableSpaces ?? 0} available</span>
        </div>
      </div>

      {/* Recent entries */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Recent Entries</h2>
          <Link to="/entries" className="text-sm text-primary-600 font-medium hover:underline flex items-center gap-1">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {stats?.recentEntries?.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <Car size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No entries yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {stats?.recentEntries?.map((entry, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Car size={16} className="text-primary-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-gray-900">{entry.plateNumber}</p>
                  <p className="text-xs text-gray-400 truncate">{entry.parkingName} · {entry.parkingCode}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className={`badge-${entry.status === 'parked' ? 'green' : 'blue'}`}>
                    {entry.status}
                  </span>
                  <p className="text-xs text-gray-400 mt-1 flex items-center gap-1 justify-end">
                    <Clock size={10} />
                    {format(new Date(entry.entryDateTime), 'HH:mm')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
