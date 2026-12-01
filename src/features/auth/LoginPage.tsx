import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNeevStore } from '@/store/useNeevStore';
import { neevApi } from '@/services/api';
import { AnimatedButton } from '@/components/AnimatedButton';
import { ArrowRight } from 'lucide-react';

const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];
const PROFESSIONS = [
  'Founder / Entrepreneur',
  'Student',
  'Software Engineer',
  'Product Manager / Designer',
  'CA / Legal / Finance',
  'Business Operator / MSME',
  'Consultant / Freelancer',
  'Other',
];

export const LoginPage: React.FC = () => {
  const setUser = useNeevStore((s) => s.setUser);

  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState(GENDERS[0]);
  const [profession, setProfession] = useState(PROFESSIONS[0]);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError('Please enter your email address and password.');
      return;
    }
    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      const parsedAge = Number(age);
      if (!parsedAge || parsedAge < 13 || parsedAge > 100) {
        setError('Please enter a valid age (13–100).');
        return;
      }
    }

    setLoading(true);
    try {
      const session =
        mode === 'register'
          ? await neevApi.register({
              email: email.trim(),
              name: name.trim(),
              password,
              age: Number(age),
              gender,
              profession,
            })
          : await neevApi.login(email.trim(), password);
      setUser(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 22 }}
        className="bg-beige-50 border-2 border-beige-300 rounded-3xl p-6 sm:p-8 shadow-flyer"
      >
          <div className="mb-5">
            <span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest text-cherry-600 font-bold bg-cherry-50 px-2.5 py-1 rounded-full border border-cherry-200">
              <img src="/neev-icon.png" alt="Neev" className="w-4 h-4 rounded-full object-cover" /> NEEV FOUNDER ACCESS
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink-900 mt-2">
              {mode === 'login' ? 'Sign In to Neev' : 'Create Founder Profile'}
            </h2>
          </div>

          <div className="flex p-1 bg-beige-200 rounded-xl border border-beige-300 mb-5">
            <button
              type="button"
              onClick={() => { setMode('register'); setError(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                mode === 'register' ? 'bg-cherry-600 text-white shadow-sm' : 'text-ink-700 hover:text-ink-900'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => { setMode('login'); setError(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                mode === 'login' ? 'bg-cherry-600 text-white shadow-sm' : 'text-ink-700 hover:text-ink-900'
              }`}
            >
              Sign In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <>
                <div>
                  <label htmlFor="reg-name" className="block text-xs font-mono uppercase font-semibold text-ink-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-beige-300 text-sm text-ink-900 focus:border-cherry-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-age" className="block text-xs font-mono uppercase font-semibold text-ink-700 mb-1">
                      Age
                    </label>
                    <input
                      id="reg-age"
                      type="number"
                      min={13}
                      max={100}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="24"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-beige-300 text-sm text-ink-900 focus:border-cherry-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-gender" className="block text-xs font-mono uppercase font-semibold text-ink-700 mb-1">
                      Gender
                    </label>
                    <select
                      id="reg-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-beige-300 text-sm text-ink-900 focus:border-cherry-500 focus:outline-none"
                    >
                      {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-profession" className="block text-xs font-mono uppercase font-semibold text-ink-700 mb-1">
                    Profession
                  </label>
                  <select
                    id="reg-profession"
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-beige-300 text-sm text-ink-900 focus:border-cherry-500 focus:outline-none"
                  >
                    {PROFESSIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-mono uppercase font-semibold text-ink-700 mb-1">
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="founder@startup.in"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-beige-300 text-sm text-ink-900 focus:border-cherry-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-mono uppercase font-semibold text-ink-700 mb-1">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-beige-300 text-sm text-ink-900 focus:border-cherry-500 focus:outline-none"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-cherry-50 border border-cherry-200 text-xs font-medium text-cherry-700">
                {error}
              </div>
            )}

            <AnimatedButton type="submit" disabled={loading} className="w-full py-3 mt-1">
              <span>{loading ? 'Verifying...' : mode === 'login' ? 'Sign In & Continue' : 'Create Profile & Start'}</span>
              <ArrowRight className="w-4 h-4" />
            </AnimatedButton>
          </form>

          <p className="text-[11px] text-ink-500 mt-4 text-center">
            Start with our Idea Analyzer immediately at ₹0 after signing in.
          </p>
      </motion.div>
    </div>
  );
};
