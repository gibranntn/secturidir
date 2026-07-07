import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api/client';
import { Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import LoginScene from '../components/LoginScene';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const data = await request<{ token: string, user: any }>('/auth/login', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            });

            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));

            // Redirect to first permitted route
            const u = data.user;
            const perms: string[] = u.role === 'ADMIN' ? [] :
                (typeof u.permissions === 'string' ? JSON.parse(u.permissions || '[]') : (u.permissions || []));
            const hasPerm = (p: string) => u.role === 'ADMIN' || perms.includes(p);

            if (hasPerm('VIEW_DASHBOARD')) navigate('/');
            else if (hasPerm('VIEW_CONTACTS')) navigate('/contacts');
            else if (hasPerm('VIEW_LISTS')) navigate('/lists');
            else if (hasPerm('VIEW_CAMPAIGNS')) navigate('/campaigns');
            else if (hasPerm('VIEW_EVENTS')) navigate('/events');
            else navigate('/lists'); // fallback
        } catch (err: any) {
            setError('Credenciales inválidas. Por favor intenta de nuevo.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
            {/* 3D Background */}
            <LoginScene />

            {/* Content Container */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="relative z-10 w-full max-w-md"
            >
                <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl shadow-2xl overflow-hidden">
                    <div className="p-8">
                        <div className="text-center mb-8">
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                                className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-lg shadow-blue-500/30"
                            >
                                <Lock className="text-white" size={28} />
                            </motion.div>
                            <h1 className="text-3xl font-bold text-white mb-2">Bienvenido</h1>
                            <p className="text-blue-200">Ingresa a tu cuenta para continuar</p>
                        </div>

                        {error && (
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl flex items-start gap-3 text-red-200 text-sm backdrop-blur-sm"
                            >
                                <AlertCircle size={18} className="shrink-0 mt-0.5" />
                                <p>{error}</p>
                            </motion.div>
                        )}

                        <form onSubmit={handleLogin} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-blue-200 ml-1">Correo Electrónico</label>
                                <div className="relative group">
                                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-300 group-focus-within:text-blue-400 transition-colors" size={18} />
                                    <input
                                        type="email"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full box-border pl-10 pr-4 py-3 bg-slate-900/50 focus:bg-slate-900/70 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-white placeholder:text-slate-500"
                                        placeholder="nombre@ejemplo.com"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-blue-200 ml-1">Contraseña</label>
                                <div className="relative group">
                                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-300 group-focus-within:text-blue-400 transition-colors" size={18} />
                                    <input
                                        type="password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full box-border pl-10 pr-4 py-3 bg-slate-900/50 focus:bg-slate-900/70 border border-white/10 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-white placeholder:text-slate-500"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn-3d w-full flex items-center justify-center gap-2 mt-4"
                                style={{ width: '100%' }}
                            >
                                {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
                                {!loading && <ArrowRight size={18} />}
                            </button>
                        </form>
                    </div>
                    <div className="bg-slate-900/30 p-4 text-center border-t border-white/5 backdrop-blur-md">
                        <p className="text-xs text-slate-400">
                            Institutional CRM &copy; 2025
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
