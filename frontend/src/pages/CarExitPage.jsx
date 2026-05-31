import { useState } from 'react'
import api from '../api/axios'
import { CarFront, Search, Receipt, Clock, MapPin, DollarSign } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function CarExitPage() {
  const [ticketNumber, setTicketNumber] = useState('')
  const [loading, setLoading] = useState(false)
  const [bill, setBill] = useState(null)
  const [processing, setProcessing] = useState(false)

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!ticketNumber.trim()) { toast.error('Enter a ticket number'); return }
    setLoading(true)
    setBill(null)
    try {
      const res = await api.get(`/entries/ticket/${ticketNumber.trim().toUpperCase()}`)
      const entry = res.data.data
      if (entry.status === 'exited') {
        toast.error('This vehicle has already exited.')
        return
      }
      setBill({ preview: true, ...entry })
    } catch (err) {
      toast.error(err.response?.data?.message || 'Ticket not found')
    } finally { setLoading(false) }
  }

  const handleExit = async () => {
    setProcessing(true)
    try {
      const res = await api.put(`/entries/exit/${ticketNumber.trim().toUpperCase()}`)
      setBill({ preview: false, ...res.data.data.bill })
      toast.success('Exit processed successfully!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process exit')
    } finally { setProcessing(false) }
  }

  const reset = () => { setBill(null); setTicketNumber('') }

  return (
    <div className="space-y-5 animate-fade-in max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Car Exit</h1>
        <p className="text-gray-500 text-sm">Process vehicle exit and generate bill</p>
      </div>

      {/* Search form */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Enter Ticket Number</h2>
        <form onSubmit={handleSearch} className="flex gap-3">
          <input
            className="input-field flex-1 uppercase font-mono"
            placeholder="TKT-XXXXXXXX-XXXX"
            value={ticketNumber}
            onChange={e => setTicketNumber(e.target.value.toUpperCase())}
          />
          <button type="submit" disabled={loading} className="btn-primary flex items-center gap-2 flex-shrink-0">
            {loading ? <div className="spinner w-4 h-4" /> : <><Search size={16} /><span>Find</span></>}
          </button>
        </form>
      </div>

      {/* Preview / Bill */}
      {bill && (
        <div className="card animate-slide-up">
          {bill.preview ? (
            <>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 bg-yellow-100 rounded-xl flex items-center justify-center">
                  <CarFront size={20} className="text-yellow-600" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-900">Vehicle Found</h2>
                  <p className="text-sm text-gray-500">Review details before processing exit</p>
                </div>
              </div>
              <div className="space-y-3 mb-6">
                {[
                  ['Ticket Number', bill.ticketNumber],
                  ['Plate Number', bill.plateNumber],
                  ['Parking', `${bill.parkingCode} — ${bill.parkingName}`],
                  ['Entry Time', format(new Date(bill.entryDateTime), 'dd MMM yyyy, HH:mm:ss')],
                  ['Fee/Hour', `${bill.feePerHour?.toLocaleString()} RWF`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between py-2 border-b border-gray-50">
                    <span className="text-sm text-gray-500">{label}</span>
                    <span className="text-sm font-semibold text-gray-900">{value}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-3">
                <button onClick={reset} className="btn-secondary flex-1">Cancel</button>
                <button onClick={handleExit} disabled={processing} className="btn-success flex-1 flex items-center justify-center gap-2">
                  {processing ? <div className="spinner w-4 h-4" /> : <><CarFront size={16} /><span>Process Exit</span></>}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Final Bill */}
              <div className="text-center mb-6">
                <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Receipt size={26} className="text-emerald-600" />
                </div>
                <h2 className="font-bold text-xl text-gray-900">Parking Bill</h2>
                <p className="text-gray-500 text-sm">XWZ LTD — Kigali Parking Management</p>
              </div>

              <div className="bg-gray-50 rounded-xl p-4 space-y-3 mb-5">
                {[
                  ['Ticket No.', bill.ticketNumber],
                  ['Plate Number', bill.plateNumber],
                  ['Parking', bill.parkingName],
                  ['Location', bill.parkingLocation],
                  ['Entry Time', format(new Date(bill.entryDateTime), 'dd MMM yyyy, HH:mm:ss')],
                  ['Exit Time', format(new Date(bill.exitDateTime), 'dd MMM yyyy, HH:mm:ss')],
                  ['Duration', bill.duration],
                  ['Rate', `${bill.feePerHour?.toLocaleString()} RWF/hr`],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-sm text-gray-500">{label}</span>
                    <span className="text-sm font-medium text-gray-900">{value}</span>
                  </div>
                ))}
              </div>

              <div className="bg-primary-600 rounded-xl p-4 text-white text-center mb-5">
                <p className="text-sm opacity-80 mb-1">Total Amount Due</p>
                <p className="text-3xl font-bold">{bill.chargedAmount?.toLocaleString()} RWF</p>
              </div>

              <div className="text-center text-xs text-gray-400 mb-4">
                Thank you for using XWZ Parking. Drive safely!
              </div>

              <button onClick={reset} className="btn-primary w-full">Process Another Exit</button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
