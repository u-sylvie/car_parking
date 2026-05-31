import { useState, useEffect, useCallback } from 'react'
import api from '../api/axios'
import { Car, Plus, Search, Ticket, X, Clock, MapPin } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function CarEntriesPage() {
  const [entries, setEntries] = useState([])
  const [meta, setMeta] = useState({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [showTicket, setShowTicket] = useState(null)
  const [parkings, setParkings] = useState([])
  const [form, setForm] = useState({ plateNumber: '', parkingCode: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/entries', {
        params: { page, limit: 10, search: search || undefined, status: statusFilter || undefined }
      })
      setEntries(res.data.data)
      setMeta(res.data.meta)
    } catch { toast.error('Failed to load entries') }
    finally { setLoading(false) }
  }, [page, search, statusFilter])

  useEffect(() => { fetchEntries() }, [fetchEntries])
  useEffect(() => {
    api.get('/parkings', { params: { limit: 100 } }).then(r => setParkings(r.data.data)).catch(() => {})
  }, [])

  const validate = () => {
    const e = {}
    if (!form.plateNumber.trim()) e.plateNumber = 'Plate number required'
    if (!form.parkingCode) e.parkingCode = 'Select a parking'
    return e
  }

  const handleEntry = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      const res = await api.post('/entries', form)
      toast.success('Car entry registered!')
      setShowModal(false)
      setShowTicket(res.data.data.ticket)
      setForm({ plateNumber: '', parkingCode: '' })
      fetchEntries()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to register entry')
    } finally { setSaving(false) }
  }

  const set = (f) => (e) => { setForm(p => ({ ...p, [f]: e.target.value })); setErrors(p => ({ ...p, [f]: '' })) }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Car Entries</h1>
          <p className="text-gray-500 text-sm">Register and track vehicle entries</p>
        </div>
        <button onClick={() => { setShowModal(true); setErrors({}) }} className="btn-primary flex items-center gap-2">
          <Plus size={18} /><span>Register Entry</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input-field pl-9" placeholder="Search plate, ticket..."
            value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className="input-field max-w-[160px]" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}>
          <option value="">All Status</option>
          <option value="parked">Parked</option>
          <option value="exited">Exited</option>
        </select>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Ticket', 'Plate Number', 'Parking', 'Entry Time', 'Exit Time', 'Amount', 'Status'].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12"><div className="spinner w-6 h-6 mx-auto" /></td></tr>
              ) : entries.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">
                  <Car size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No entries found</p>
                </td></tr>
              ) : entries.map(e => (
                <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                  <td className="table-cell"><span className="font-mono text-xs text-primary-600 font-semibold">{e.ticketNumber}</span></td>
                  <td className="table-cell"><span className="font-semibold">{e.plateNumber}</span></td>
                  <td className="table-cell">
                    <div>
                      <p className="font-medium text-xs">{e.parkingCode}</p>
                      <p className="text-xs text-gray-400 truncate max-w-[120px]">{e.parkingName}</p>
                    </div>
                  </td>
                  <td className="table-cell text-xs">
                    <div className="flex items-center gap-1 text-gray-600">
                      <Clock size={11} />
                      {format(new Date(e.entryDateTime), 'dd/MM/yy HH:mm')}
                    </div>
                  </td>
                  <td className="table-cell text-xs text-gray-500">
                    {e.exitDateTime ? format(new Date(e.exitDateTime), 'dd/MM/yy HH:mm') : '—'}
                  </td>
                  <td className="table-cell">
                    <span className={e.chargedAmount > 0 ? 'font-semibold text-emerald-600' : 'text-gray-400'}>
                      {e.chargedAmount > 0 ? `${e.chargedAmount.toLocaleString()} RWF` : '—'}
                    </span>
                  </td>
                  <td className="table-cell">
                    <span className={e.status === 'parked' ? 'badge-green' : 'badge-blue'}>{e.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {meta.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">Page {page} of {meta.totalPages} · {meta.total} total</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p-1)} className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-40">Prev</button>
              <button disabled={page === meta.totalPages} onClick={() => setPage(p => p+1)} className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Entry Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="font-bold text-lg">Register Car Entry</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>
            <form onSubmit={handleEntry} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Plate Number</label>
                <input className={`input-field uppercase ${errors.plateNumber ? 'border-red-400' : ''}`}
                  placeholder="RAB 123 A" value={form.plateNumber} onChange={set('plateNumber')} />
                {errors.plateNumber && <p className="text-red-500 text-xs mt-1">{errors.plateNumber}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Parking Location</label>
                <select className={`input-field ${errors.parkingCode ? 'border-red-400' : ''}`}
                  value={form.parkingCode} onChange={set('parkingCode')}>
                  <option value="">Select parking...</option>
                  {parkings.filter(p => p.availableSpaces > 0).map(p => (
                    <option key={p.code} value={p.code}>
                      {p.code} — {p.name} ({p.availableSpaces} spaces)
                    </option>
                  ))}
                </select>
                {errors.parkingCode && <p className="text-red-500 text-xs mt-1">{errors.parkingCode}</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {saving ? <div className="spinner w-4 h-4" /> : <><Car size={16} /><span>Register</span></>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ticket Modal */}
      {showTicket && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm animate-slide-up">
            <div className="bg-dark-800 rounded-t-2xl p-6 text-white text-center">
              <div className="w-12 h-12 bg-primary-500 rounded-full flex items-center justify-center mx-auto mb-3">
                <Ticket size={24} />
              </div>
              <h2 className="font-bold text-lg">Parking Ticket</h2>
              <p className="text-gray-400 text-sm">XWZ LTD - Kigali Parking</p>
            </div>
            <div className="p-6 space-y-3">
              {[
                ['Ticket No.', showTicket.ticketNumber],
                ['Plate Number', showTicket.plateNumber],
                ['Parking', showTicket.parkingName],
                ['Location', showTicket.parkingLocation],
                ['Entry Time', format(new Date(showTicket.entryDateTime), 'dd MMM yyyy, HH:mm:ss')],
                ['Fee/Hour', `${showTicket.feePerHour?.toLocaleString()} RWF`],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between items-start">
                  <span className="text-sm text-gray-500">{label}</span>
                  <span className="text-sm font-semibold text-gray-900 text-right max-w-[55%]">{value}</span>
                </div>
              ))}
              <div className="border-t border-dashed border-gray-200 pt-3 mt-3">
                <p className="text-xs text-center text-gray-400">Please keep this ticket. Present on exit.</p>
              </div>
            </div>
            <div className="px-6 pb-6">
              <button onClick={() => setShowTicket(null)} className="btn-primary w-full">Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
