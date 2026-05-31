import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Eye, EyeOff, ParkingSquare, LogIn } from 'lucide-react'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: 'admin@xwzparking.rw', password: '' });
  const [role, setRole] = useState('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(prev => ({ ...prev, email: role === 'admin' ? 'admin@xwzparking.rw' : 'attendant@xwzparking.rw' }));
  }, [role]);

  const validate = () => {
    const errs = {}
    if (!form.email) errs.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Invalid email'
    if (!form.password) errs.password = 'Password is required'
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      toast.success(`Welcome back, ${user.firstName}!`)
      navigate('/dashboard')
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-dark-800 flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 bg-primary-500 rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-48 h-48 bg-blue-400 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-16">
            <div className="w-10 h-10 bg-primary-500 rounded-xl flex items-center justify-center">
              <ParkingSquare size={22} className="text-white" />
            </div>
            <span className="text-white font-bold text-xl">XWZ Parking</span>
          </div>
          <h2 className="text-4xl font-bold text-white leading-tight mb-4">
            Smart Parking<br />Management for<br />
            <span className="text-primary-400">Kigali, Rwanda</span>
          </h2>
          <p className="text-gray-400 text-lg leading-relaxed">
            Efficiently manage parking spaces, track vehicles, and generate real-time reports across all locations.
          </p>
        </div>
        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[
            { label: 'Parking Zones', value: '4+' },
            { label: 'Daily Vehicles', value: '500+' },
            { label: 'Uptime', value: '99.9%' },
          ].map(stat => (
            <div key={stat.label} className="bg-white/10 rounded-xl p-4 text-center">
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-xs text-gray-400 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 bg-gray-50">
        <div className="w-full max-w-md animate-slide-up">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <ParkingSquare size={18} className="text-white" />
            </div>
            <span className="font-bold text-gray-900">XWZ Parking</span>
          </div>

          <div className="card">
             <div className="mb-8">
               <h1 className="text-2xl font-bold text-gray-900">Sign in as {role === 'admin' ? 'Admin' : 'Attendant'}</h1>
               <p className="text-gray-500 mt-1 text-sm">Enter your credentials to continue</p>
              </div>

             <div className="flex gap-3 mb-6">
               <button
                 onClick={() => setRole('admin')}
                 className={`flex-1 px-4 py-2 bg-white rounded-md text-gray-700 hover:bg-gray-100 ${role === 'admin' ? 'bg-primary-500 text-white' : ''}`}
               >
                 Admin
               </button>
               <button
                 onClick={() => setRole('attendant')}
                 className={`flex-1 px-4 py-2 bg-white rounded-md text-gray-700 hover:bg-gray-100 ${role === 'attendant' ? 'bg-primary-500 text-white' : ''}`}
               >
                 Attendant
               </button>
             </div>

             <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Email address</label>
                 <input
                   type="email"
                   className={`input-field ${errors.email ? 'border-red-400 focus:ring-red-400' : ''}`}
                   placeholder={role === 'admin' ? 'admin@xwzparking.rw' : 'attendant@xwzparking.rw'}
                   value={form.email}
                   onChange={e => { setForm(p => ({ ...p, email: e.target.value })); setErrors(p => ({ ...p, email: '' })) }}
                 />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className={`input-field pr-11 ${errors.password ? 'border-red-400 focus:ring-red-400' : ''}`}
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={e => { setForm(p => ({ ...p, password: e.target.value })); setErrors(p => ({ ...p, password: '' })) }}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    onClick={() => setShowPassword(p => !p)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
              </div>

               <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
                 {loading ? <div className="spinner w-5 h-5" /> : <><LogIn size={18} /><span>Sign in as {role === 'admin' ? 'Admin' : 'Attendant'}</span></>}
               </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-6">
              Don't have an account?{' '}
              <Link to="/register" className="text-primary-600 font-semibold hover:underline">Create one</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
