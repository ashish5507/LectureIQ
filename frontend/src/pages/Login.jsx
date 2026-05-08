import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const success = await login(email, password);
    if (success) {
      navigate('/dashboard');
    } else {
      setError('Login failed. Please check your credentials and try again.');
    }
    
    setIsLoading(false);
  };

  return (
    <div className="flex min-h-screen w-full font-sans overflow-hidden bg-white">

      <div className="flex-1 flex flex-col justify-center items-center relative p-6 lg:p-12 z-10">

        <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
          <div className="absolute -top-[20%] -left-[10%] w-[70%] h-[70%] rounded-full bg-gradient-to-br from-emerald-50/80 to-[#1C3F2B]/5 blur-[100px]"></div>
          <div className="absolute bottom-[10%] -right-[20%] w-[60%] h-[60%] rounded-full bg-gradient-to-tl from-[#1C3F2B]/5 to-transparent blur-[80px]"></div>
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSIjZmZmIiAvPgo8Y2lyY2xlIGN4PSIxIiBjeT0iMSIgcj0iMSIgZmlsbD0iIzAwMCIgb3BhY2l0eT0iMC4wMyIgLz4KPC9zdmc+')] opacity-50 mix-blend-multiply"></div>
        </div>

        <div className="absolute top-8 left-8 lg:top-12 lg:left-12">
          <div className="flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-md rounded-full border border-slate-200/50 shadow-sm">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs font-semibold text-slate-600 tracking-wide uppercase">LectureIQ Secure</span>
          </div>
        </div>

        <div className="w-full max-w-[440px] relative z-10 mt-12">

          <div className="absolute inset-0 bg-gradient-to-tr from-[#1C3F2B]/10 to-transparent rounded-[2rem] transform rotate-3 scale-[1.02] -z-20 blur-[2px]"></div>
          <div className="absolute inset-0 bg-white/40 backdrop-blur-xl border border-white/60 rounded-[2rem] transform -rotate-2 -z-10 shadow-xl"></div>

          <div className="bg-white/90 backdrop-blur-2xl p-10 rounded-[2rem] shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] border border-white">

            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-[#1C3F2B] to-[#2A5C3F] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-[#1C3F2B]/20 transform transition-transform hover:scale-105 duration-300">
                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Welcome back</h1>
              <p className="text-slate-500 mt-2 text-sm font-medium">
                Continue your learning journey.
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50/80 backdrop-blur-sm border border-red-200 text-red-600 text-sm rounded-xl font-medium flex items-center gap-3">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800 uppercase tracking-wide ml-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full h-14 px-5 bg-slate-50/50 border-2 border-slate-100 rounded-2xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#1C3F2B] focus:shadow-[0_0_0_4px_rgba(28,63,43,0.1)] transition-all duration-300"
                  placeholder="student@university.edu"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center ml-1">
                  <label className="text-xs font-bold text-slate-800 uppercase tracking-wide">Password</label>
                  <a href="#" className="text-xs font-bold text-[#1C3F2B] hover:text-[#2A5C3F] transition-colors">Forgot?</a>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full h-14 pl-5 pr-14 bg-slate-50/50 border-2 border-slate-100 rounded-2xl text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#1C3F2B] focus:shadow-[0_0_0_4px_rgba(28,63,43,0.1)] transition-all duration-300"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-[#1C3F2B] transition-colors bg-white rounded-lg shadow-sm border border-slate-100"
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59" /></svg>
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-14 mt-4 bg-gradient-to-r from-[#1C3F2B] to-[#122b1c] text-white font-bold rounded-2xl transition-all duration-300 hover:shadow-[0_10px_25px_-5px_rgba(28,63,43,0.5)] hover:-translate-y-1 active:translate-y-0 flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-in-out"></div>
                {isLoading ? (
                  <svg className="animate-spin h-6 w-6 text-white relative z-10" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                ) : (
                  <span className="relative z-10 flex items-center gap-2 text-lg">
                    Access Dashboard
                    <svg className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                  </span>
                )}
              </button>
            </form>
          </div>

          <p className="text-center text-sm text-slate-600 mt-10 font-medium">
            New to LectureIQ?{' '}
            <Link to="/signup" className="font-bold text-[#1C3F2B] hover:text-[#2A5C3F] relative after:content-[''] after:absolute after:-bottom-1 after:left-0 after:w-full after:h-[2px] after:bg-[#1C3F2B] after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:origin-left">
              Create your account
            </Link>
          </p>
        </div>

        <div className="absolute bottom-8 flex items-center gap-4 opacity-70 hover:opacity-100 transition-opacity">
          <div className="flex -space-x-3">
            <div className="w-10 h-10 rounded-full border-2 border-white bg-slate-200 shadow-sm flex items-center justify-center text-xs font-bold text-slate-500">UCLA</div>
            <div className="w-10 h-10 rounded-full border-2 border-white bg-[#1C3F2B] shadow-sm flex items-center justify-center text-xs font-bold text-white">MIT</div>
            <div className="w-10 h-10 rounded-full border-2 border-white bg-emerald-600 shadow-sm flex items-center justify-center text-xs font-bold text-white">NYU</div>
          </div>
          <p className="text-sm font-semibold text-slate-600">Trusted by students worldwide</p>
        </div>
      </div>

      <div className="hidden lg:flex flex-1 bg-[#0a1710] relative overflow-hidden items-center justify-center">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-[#2A5C3F] via-[#1C3F2B] to-[#0a1710] opacity-90"></div>
        <div className="absolute -bottom-[20%] -left-[10%] w-[60%] h-[60%] rounded-full bg-[#3e8a5e] blur-[150px] opacity-40 mix-blend-screen animate-pulse"></div>

        <div className="absolute top-1/4 right-1/4 w-32 h-32 border border-white/10 rounded-3xl transform rotate-12 backdrop-blur-sm bg-white/5 animate-[bounce_8s_infinite]"></div>
        <div className="absolute bottom-1/3 left-1/4 w-24 h-24 border border-white/10 rounded-full backdrop-blur-sm bg-white/5 animate-[bounce_6s_infinite_reverse]"></div>

        <div className="relative z-10 max-w-xl p-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-emerald-300 font-semibold text-sm mb-8 backdrop-blur-md">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>
            Lightning Fast Processing
          </div>
          <h2 className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-emerald-100 to-[#8BAF9A] mb-6 leading-tight drop-shadow-2xl">
            Master complex concepts in minutes.
          </h2>
          <p className="text-[#A3C7B2] text-xl font-medium leading-relaxed max-w-md mb-12 shadow-black drop-shadow-md">
            Your personal AI tutor is ready. Paste a link, and let's turn that 2-hour lecture into actionable knowledge.
          </p>

          <div className="bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-2xl border border-white/20 rounded-[2rem] p-8 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] transform transition-all duration-700 hover:-translate-y-4 hover:rotate-2 group">
            <div className="flex items-center justify-between mb-6 border-b border-white/10 pb-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                  <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                </div>
                <div>
                  <h3 className="text-white font-bold text-xl">Exam Prep Generated</h3>
                  <p className="text-emerald-300/80 font-semibold text-sm">Operating Systems</p>
                </div>
              </div>
              <div className="px-3 py-1 bg-white/10 rounded-full text-xs font-bold text-white tracking-widest uppercase">Ready</div>
            </div>
            <div className="space-y-4">
              <div className="h-3 bg-white/20 rounded-full w-full overflow-hidden relative">
                <div className="absolute top-0 left-0 h-full bg-emerald-400 w-full animate-[pulse_2s_ease-in-out_infinite]"></div>
              </div>
              <div className="h-3 bg-white/10 rounded-full w-3/4"></div>
              <div className="h-3 bg-white/10 rounded-full w-5/6"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}