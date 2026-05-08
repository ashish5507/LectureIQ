import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  const navigate = useNavigate();
  const { signup } = useAuth();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const success = await signup(email, password, name);
    if (success) {
      navigate('/dashboard');
    } else {
      setError('Signup failed. Please try again or use a different email.');
    }
    
    setIsLoading(false);
  };

  const criteria = {
    length: password.length >= 8,
    number: /\d/.test(password),
    special: /[!@#$%^&*]/.test(password)
  };
  const strengthScore = Object.values(criteria).filter(Boolean).length;

  return (
    <div className="flex min-h-screen w-full font-sans overflow-hidden bg-[#FAFAFA] text-slate-900">

      <div className="hidden lg:flex flex-1 relative overflow-hidden items-center justify-center bg-[#0A192F]">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-[#112240] via-[#0A192F] to-[#020C1B] opacity-90"></div>
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[100px] animate-[pulse_8s_ease-in-out_infinite_reverse]"></div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCI+PHBhdGggZD0iTTAgMGgyMHYyMEgweiIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjEiIGN5PSIxIiByPSIxIiBmaWxsPSJyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDQpIi8+PC9zdmc+')]"></div>

        <div className={`relative z-10 w-full max-w-2xl p-12 transition-all duration-1000 transform ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-blue-900/30 backdrop-blur-md border border-blue-500/20 text-blue-300 font-bold text-xs mb-8 shadow-lg tracking-widest uppercase">
            <div className="w-2 h-2 rounded-full bg-blue-400 animate-ping"></div>
            Intelligence Platform
          </div>

          <h2 className="text-5xl lg:text-6xl font-black text-white mb-6 leading-[1.1] tracking-tight drop-shadow-lg">
            Master the material. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-300">Own the semester.</span>
          </h2>
          <p className="text-slate-300 text-xl font-light leading-relaxed mb-12 max-w-lg">
            Upload any lecture, and watch our engine instantly map out the core concepts, exam questions, and critical insights.
          </p>

          <div className="relative group perspective-1000 mt-8 max-w-md">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/30 to-indigo-600/30 rounded-[2.5rem] blur opacity-50 group-hover:opacity-100 transition duration-700"></div>
            <div className="relative bg-[#112240]/80 backdrop-blur-2xl border border-white/10 p-8 rounded-[2rem] shadow-2xl transform transition-all duration-500 hover:-translate-y-2 hover:rotate-1">
              <div className="flex justify-between items-center mb-8">
                <div className="flex gap-4 items-center">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-blue-400/30">
                    <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                  </div>
                  <div>
                    <h3 className="text-white font-extrabold text-lg tracking-wide">Data Extraction</h3>
                    <p className="text-blue-300 text-sm font-medium">Processing algorithms...</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="h-2.5 bg-slate-700/50 rounded-full w-full overflow-hidden relative"><div className="absolute top-0 left-0 h-full bg-blue-500 w-full animate-[pulse_2s_ease-in-out_infinite]"></div></div>
                <div className="h-2.5 bg-slate-700/50 rounded-full w-4/5 overflow-hidden relative"><div className="absolute top-0 left-0 h-full bg-blue-400 w-full animate-[pulse_2s_ease-in-out_infinite_0.5s]"></div></div>
                <div className="h-2.5 bg-slate-700/50 rounded-full w-2/3 overflow-hidden relative"><div className="absolute top-0 left-0 h-full bg-indigo-400 w-full animate-[pulse_2s_ease-in-out_infinite_1s]"></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center relative p-6 lg:p-12 z-10 bg-[#FAFAFA]">
        <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none"></div>

        <div className={`w-full max-w-[440px] relative z-10 transition-all duration-1000 delay-300 transform ${mounted ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'}`}>
          <div className="mb-10 text-center lg:text-left pl-2">
            <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">Create Account</h1>
            <p className="text-slate-500 text-base font-medium">Join the next generation of accelerated learning.</p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-100 to-transparent rounded-[2rem] transform rotate-3 scale-[1.02] -z-20 blur-[2px]"></div>
            <div className="absolute inset-0 bg-white/60 backdrop-blur-xl border border-white rounded-[2rem] transform -rotate-2 -z-10 shadow-lg"></div>

            <div className="bg-white/95 backdrop-blur-2xl p-10 rounded-[2rem] shadow-[0_20px_40px_-15px_rgba(10,25,47,0.08)] border border-white">

              {error && (
                <div className="mb-6 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl font-medium flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="relative group">
                  <input
                    type="text"
                    id="fullName"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="peer w-full h-14 px-5 pt-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-900 placeholder-transparent focus:bg-white focus:outline-none focus:border-[#0A192F] focus:shadow-[0_0_0_4px_rgba(10,25,47,0.1)] transition-all duration-300 font-medium"
                    placeholder="Ashish Joshi"
                  />
                  <label htmlFor="fullName" className="absolute left-5 top-4 text-slate-400 text-sm font-bold tracking-wide transition-all duration-300 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:text-sm peer-focus:-translate-y-3 peer-focus:text-[10px] peer-focus:text-[#0A192F] peer-valid:-translate-y-3 peer-valid:text-[10px] uppercase">
                    Full Name
                  </label>
                </div>

                <div className="relative group">
                  <input
                    type="email"
                    id="emailAddress"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="peer w-full h-14 px-5 pt-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-900 placeholder-transparent focus:bg-white focus:outline-none focus:border-[#0A192F] focus:shadow-[0_0_0_4px_rgba(10,25,47,0.1)] transition-all duration-300 font-medium"
                    placeholder="student@university.edu"
                  />
                  <label htmlFor="emailAddress" className="absolute left-5 top-4 text-slate-400 text-sm font-bold tracking-wide transition-all duration-300 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:text-sm peer-focus:-translate-y-3 peer-focus:text-[10px] peer-focus:text-[#0A192F] peer-valid:-translate-y-3 peer-valid:text-[10px] uppercase">
                    Email Address
                  </label>
                </div>

                <div className="space-y-4">
                  <div className="relative group">
                    <input
                      type="password"
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="peer w-full h-14 px-5 pt-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-slate-900 placeholder-transparent focus:bg-white focus:outline-none focus:border-[#0A192F] focus:shadow-[0_0_0_4px_rgba(10,25,47,0.1)] transition-all duration-300 font-medium"
                      placeholder="••••••••"
                    />
                    <label htmlFor="password" className="absolute left-5 top-4 text-slate-400 text-sm font-bold tracking-wide transition-all duration-300 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:text-sm peer-focus:-translate-y-3 peer-focus:text-[10px] peer-focus:text-[#0A192F] peer-valid:-translate-y-3 peer-valid:text-[10px] uppercase">
                      Create Password
                    </label>
                  </div>

                  <div className="bg-blue-50/50 rounded-xl p-4 border border-blue-100/50">
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-3 transition-opacity duration-300">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 ${criteria.length ? 'bg-blue-500 shadow-md shadow-blue-500/20 scale-100' : 'bg-slate-200 scale-90'}`}>
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <span className={`text-xs font-bold tracking-wide transition-colors duration-300 ${criteria.length ? 'text-slate-800' : 'text-slate-400'}`}>8+ Characters</span>
                      </div>
                      <div className="flex items-center gap-3 transition-opacity duration-300">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 ${criteria.number ? 'bg-blue-500 shadow-md shadow-blue-500/20 scale-100' : 'bg-slate-200 scale-90'}`}>
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <span className={`text-xs font-bold tracking-wide transition-colors duration-300 ${criteria.number ? 'text-slate-800' : 'text-slate-400'}`}>Contains a number</span>
                      </div>
                      <div className="flex items-center gap-3 transition-opacity duration-300">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 ${criteria.special ? 'bg-blue-500 shadow-md shadow-blue-500/20 scale-100' : 'bg-slate-200 scale-90'}`}>
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <span className={`text-xs font-bold tracking-wide transition-colors duration-300 ${criteria.special ? 'text-slate-800' : 'text-slate-400'}`}>Special character (!@#)</span>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || strengthScore < 3}
                  className="w-full h-14 mt-8 relative group overflow-hidden rounded-2xl bg-[#0A192F] text-white shadow-[0_8px_20px_-4px_rgba(10,25,47,0.3)] hover:shadow-[0_15px_30px_-5px_rgba(10,25,47,0.4)] transition-all duration-300 hover:-translate-y-1 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  <div className="absolute top-0 -left-[100%] w-1/2 h-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-25deg] group-hover:left-[200%] transition-all duration-1000 ease-in-out"></div>
                  <div className="relative h-full w-full flex items-center justify-center font-bold text-lg tracking-wide">
                    {isLoading ? (
                      <svg className="animate-spin h-6 w-6 text-blue-400" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                    ) : (
                      <span className="flex items-center gap-2">
                        Get Started Free
                        <svg className="w-5 h-5 transform group-hover:translate-x-1.5 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                      </span>
                    )}
                  </div>
                </button>
              </form>
            </div>
          </div>

          <p className="text-center text-sm text-slate-500 mt-10 font-medium">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#0A192F] hover:text-blue-600 relative after:content-[''] after:absolute after:-bottom-1 after:left-0 after:w-full after:h-[2px] after:bg-blue-600 after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}