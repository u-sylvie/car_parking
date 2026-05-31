import { useState, useEffect, useCallback } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import { ParkingSquare, Plus, Search, Edit2, Trash2, MapPin, DollarSign, X } from 'lucide-react'
import toast from 'react-hot-toast'

const EMPTY = { code: '', name: '', totalSpaces: '', location: '', feePerHour: '' }

export default function ParkingsPage() {
  const { isAdmin } = useAuth()
  const [parkings, setParkings] = useState([])
  const [meta, setMeta] = useState({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const fetchParkings = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get('/parkings', { params: { page, limit: 10, search: search || undefined } })
      setParkings(res.data.data)
      setMeta(res.data.meta)
    } catch { toast.error('Failed to load parkings') }
    finally { setLoading(false) }
  }, [page, search])

  useEffect(() => { fetchParkings() }, [fetchParkings])

  const validate = () => {
    const e = {}
    if (!form.code.trim()) e.code = 'Code required'
    if (!form.name.trim()) e.name = 'Name required'
    if (!form.totalSpaces || form.totalSpaces < 1) e.totalSpaces = 'Must be > 0'
    if (!form.location.trim()) e.location = 'Location required'
    if (form.feePerHour === '' || form.feePerHour < 0) e.feePerHour = 'Must be >= 0'
    return e
  }

  const openCreate = () => { setEditing(null); setForm(EMPTY); setErrors({}); setShowModal(true) }
  const openEdit = (p) => {
    setEditing(p)
    setForm({ code: p.code, name: p.name, totalSpaces: p.totalSpaces, location: p.location, feePerHour: p.feePerHour })
    setErrors({})
    setShowModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/parkings/${editing.id}`, { name: form.name, totalSpaces: +form.totalSpaces, location: form.location, feePerHour: +form.feePerHour })
        toast.success('Parking updated')
      } else {
        await api.post('/parkings', { ...form, totalSpaces: +form.totalSpaces, feePerHour: +form.feePerHour })
        toast.success('Parking registered')
      }
      setShowModal(false)
      fetchParkings()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save')
    } finally { setSaving(false) }
  }

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this parking?')) return
    try {
      await api.delete(`/parkings/${id}`)
      toast.success('Parking deactivated')
      fetchParkings()
    } catch { toast.error('Failed to deactivate') }
  }

  const set = (f) => (e) => { setForm(p => ({ ...p, [f]: e.target.value })); setErrors(p => ({ ...p, [f]: '' })) }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Parkings</h1>
          <p className="text-gray-500 text-sm">Manage parking locations and spaces</p>
        </div>
        {isAdmin() && (
          <button onClick={openCreate} className="btn-primary flex items-center gap-2">
            <Plus size={18} /><span>Add Parking</span>
          </button>
        )}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input className="input-field pl-9" placeholder="Search parkings..."
          value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                {['Code', 'Name', 'Location', 'Spaces', 'Available', 'Fee/hr', 'Status', ...(isAdmin() ? ['Actions'] : [])].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12"><div className="spinner w-6 h-6 mx-auto" /></td></tr>
              ) : parkings.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">
                  <ParkingSquare size={32} className="mx-auto mb-2 opacity-30" />
                  <p className="text-sm">No parkings found</p>
                </td></tr>
              ) : parkings.map(p => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="table-cell"><span className="font-mono font-semibold text-primary-600">{p.code}</span></td>
                  <td className="table-cell font-medium">{p.name}</td>
                  <td className="table-cell">
                    <div className="flex items-center gap-1 text-gray-500">
                      <MapPin size={12} /><span className="truncate max-w-[150px]">{p.location}</span>
                    </div>
                  </td>
                  <td className="table-cell text-center">{p.totalSpaces}</td>
                  <td className="table-cell text-center">
                    <span className={`font-semibold ${p.availableSpaces === 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {p.availableSpaces}
                    </span>
                  </td>
                  <td className="table-cell">
                    <div className="flex items-center gap-1">
                      <DollarSign size={12} className="text-gray-400" />
                      <span>{p.feePerHour.toLocaleString()} RWF</span>
                    </div>
                  </td>
                  <td className="table-cell">
                    <span className={p.isActive ? 'badge-green' : 'badge-red'}>
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {isAdmin() && (
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEdit(p)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500 transition-colors">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
            <p className="text-sm text-gray-500">Showing {((page-1)*10)+1}–{Math.min(page*10, meta.total)} of {meta.total}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p-1)} className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-40">Prev</button>
              <button disabled={page === meta.totalPages} onClick={() => setPage(p => p+1)} className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-slide-up">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="font-bold text-lg">{editing ? 'Edit Parking' : 'Register Parking'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Code</label>
                  <input className={`input-field ${errors.code ? 'border-red-400' : ''}`} placeholder="KGL-001"
                    value={form.code} onChange={set('code')} disabled={!!editing} />
                  {errors.code && <p className="text-red-500 text-xs mt-1">{errors.code}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Total Spaces</label>
                  <input type="number" min="1" className={`input-field ${errors.totalSpaces ? 'border-red-400' : ''}`}
                    placeholder="100" value={form.totalSpaces} onChange={set('totalSpaces')} />
                  {errors.totalSpaces && <p className="text-red-500 text-xs mt-1">{errors.totalSpaces}</p>}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Parking Name</label>
                <input className={`input-field ${errors.name ? 'border-red-400' : ''}`} placeholder="City Center Parking"
                  value={form.name} onChange={set('name')} />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Location</label>
                <input className={`input-field ${errors.location ? 'border-red-400' : ''}`} placeholder="KN 4 Ave, Kigali"
                  value={form.location} onChange={set('location')} />
                {errors.location && <p className="text-red-500 text-xs mt-1">{errors.location}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Fee per Hour (RWF)</label>
                <input type="number" min="0" step="50" className={`input-field ${errors.feePerHour ? 'border-red-400' : ''}`}
                  placeholder="500" value={form.feePerHour} onChange={set('feePerHour')} />
                {errors.feePerHour && <p className="text-red-500 text-xs mt-1">{errors.feePerHour}</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {saving ? <div className="spinner w-4 h-4" /> : editing ? 'Update' : 'Register'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
