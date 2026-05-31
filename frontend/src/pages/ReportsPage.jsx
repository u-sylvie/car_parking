import { useState } from 'react'
import api from '../api/axios'
import { BarChart3, Download, Search, TrendingUp, Car, DollarSign } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const today = format(new Date(), "yyyy-MM-dd'T'HH:mm")
const monthStart = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), "yyyy-MM-dd'T'HH:mm")

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('outgoing')
  const [startDate, setStartDate] = useState(monthStart)
  const [endDate, setEndDate] = useState(today)
  const [parkingCode, setParkingCode] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)

  const fetchReport = async (p = 1) => {
    if (!startDate || !endDate) { toast.error('Select date range'); return }
    setLoading(true)
    try {
      const endpoint = activeTab === 'outgoing' ? '/reports/outgoing' : '/reports/entered'
      const res = await api.get(endpoint, {
        params: { startDate: new Date(startDate).toISOString(), endDate: new Date(endDate).toISOString(), parkingCode: parkingCode || undefined, page: p, limit: 10 }
      })
      setResults(res.data)
      setPage(p)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate report')
    } finally { setLoading(false) }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-500 text-sm">Generate and analyze parking reports</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 bg-gray-100 p-1 rounded-xl w-fit">
        {[
          { key: 'outgoing', label: 'Outgoing Cars', icon: Car },
          { key: 'entered', label: 'Entered Cars', icon: TrendingUp },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => { setActiveTab(key); setResults(null) }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            }`}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Filter Parameters</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Start Date & Time</label>
            <input type="datetime-local" className="input-field" value={startDate} onChange={e => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">End Date & Time</label>
            <input type="datetime-local" className="input-field" value={endDate} onChange={e => setEndDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Parking Code (optional)</label>
            <input className="input-field uppercase" placeholder="e.g. KGL-001" value={parkingCode} onChange={e => setParkingCode(e.target.value.toUpperCase())} />
          </div>
          <div className="flex items-end">
            <button onClick={() => fetchReport(1)} disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading ? <div className="spinner w-4 h-4" /> : <><Search size={16} /><span>Generate</span></>}
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-4 animate-slide-up">
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {activeTab === 'outgoing' ? (
              <>
                <div className="card text-center">
                  <p className="text-2xl font-bold text-gray-900">{results.meta?.summary?.totalCars ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-1">Total Exits</p>
                </div>
                <div className="card text-center col-span-1 lg:col-span-3">
                  <p className="text-2xl font-bold text-emerald-600">{(results.meta?.summary?.totalRevenue ?? 0).toLocaleString()} RWF</p>
                  <p className="text-xs text-gray-500 mt-1">Total Revenue Collected</p>
                </div>
              </>
            ) : (
              <>
                <div className="card text-center">
                  <p className="text-2xl font-bold text-gray-900">{results.meta?.summary?.totalEntries ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-1">Total Entries</p>
                </div>
                <div className="card text-center">
                  <p className="text-2xl font-bold text-emerald-600">{results.meta?.summary?.currentlyParked ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-1">Currently Parked</p>
                </div>
                <div className="card text-center col-span-2">
                  <p className="text-2xl font-bold text-blue-600">{results.meta?.summary?.exited ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-1">Exited</p>
                </div>
              </>
            )}
          </div>

          {/* Table */}
          <div className="card p-0 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 text-sm">
                {activeTab === 'outgoing' ? 'Outgoing Cars' : 'Entered Cars'} — {results.meta?.total ?? 0} records
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Ticket', 'Plate', 'Parking', 'Entry Time',
                      ...(activeTab === 'outgoing' ? ['Exit Time', 'Duration', 'Amount'] : ['Status'])
                    ].map(h => <th key={h} className="table-header">{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {results.data?.length === 0 ? (
                    <tr><td colSpan={8} className="text-center py-10 text-gray-400 text-sm">No records found for this period</td></tr>
                  ) : results.data?.map(e => (
                    <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                      <td className="table-cell"><span className="font-mono text-xs text-primary-600">{e.ticketNumber}</span></td>
                      <td className="table-cell font-semibold">{e.plateNumber}</td>
                      <td className="table-cell text-xs">
                        <p className="font-medium">{e.parkingCode}</p>
                        <p className="text-gray-400">{e.parkingName}</p>
                      </td>
                      <td className="table-cell text-xs text-gray-600">{format(new Date(e.entryDateTime), 'dd/MM/yy HH:mm')}</td>
                      {activeTab === 'outgoing' ? (
                        <>
                          <td className="table-cell text-xs text-gray-600">{e.exitDateTime ? format(new Date(e.exitDateTime), 'dd/MM/yy HH:mm') : '—'}</td>
                          <td className="table-cell text-xs text-gray-500">—</td>
                          <td className="table-cell"><span className="font-semibold text-emerald-600">{e.chargedAmount?.toLocaleString()} RWF</span></td>
                        </>
                      ) : (
                        <td className="table-cell">
                          <span className={e.status === 'parked' ? 'badge-green' : 'badge-blue'}>{e.status}</span>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {results.meta?.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
                <p className="text-sm text-gray-500">Page {page} of {results.meta.totalPages}</p>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => fetchReport(page-1)} className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-40">Prev</button>
                  <button disabled={page === results.meta.totalPages} onClick={() => fetchReport(page+1)} className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-40">Next</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
