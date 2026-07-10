import { useState, useEffect } from 'react';
import { Calendar, Send } from 'lucide-react';
import { motion } from 'framer-motion';
import { request, BASE_URL } from '../api/client';
import { useNavigate } from 'react-router-dom';

interface BirthdayContact {
    id: number;
    nombre: string;
    email: string;
    institucion?: string;
    cumpleanos: string;
    photoUrl?: string;
}

export default function BirthdayWidget() {
    const navigate = useNavigate();
    const [birthdays, setBirthdays] = useState<BirthdayContact[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchBirthdays();
    }, []);

    const fetchBirthdays = async () => {
        setLoading(true);
        try {
            const data = await request<{ count: number; contacts: BirthdayContact[] }>('/birthdays/today');
            setBirthdays(data.contacts || []);
        } catch (error) {
            console.error('Error fetching birthdays:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="card-3d bg-white p-6 animate-pulse">
                <div className="h-6 bg-slate-200 rounded w-1/2 mb-4"></div>
                <div className="h-4 bg-slate-200 rounded w-3/4"></div>
            </div>
        );
    }

    return (
        <div className="card-3d bg-gradient-to-br from-pink-50 to-purple-50 p-6 shadow-xl animate-slide-up stagger-4">
            <div className="flex justify-between items-start mb-4 gap-4">
                <div>
                    <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                        <Calendar className="text-pink-600" size={20} />
                        Cumpleaños de Hoy
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                        {birthdays.length > 0 ? `${birthdays.length} persona${birthdays.length > 1 ? 's' : ''}` : 'Sin cumpleaños'}
                    </p>
                </div>
                <button
                    onClick={() => navigate('/birthdays')}
                    className="bg-gradient-to-r from-pink-500 to-purple-600 text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg shadow-pink-500/30 hover-lift transition-all"
                >
                    <Send size={16} />
                    Abrir Editor
                </button>
            </div>

            {birthdays.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                    <Calendar size={48} className="mx-auto mb-3 text-slate-300" />
                    <p className="text-sm">No hay cumpleaños hoy 🎂</p>
                </div>
            ) : (
                <div className="space-y-3">
                    {birthdays.map((contact, index) => (
                        <motion.div
                            key={contact.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="bg-white p-4 rounded-xl border border-pink-100 hover:border-pink-300 transition-colors group"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full overflow-hidden bg-gradient-to-br from-pink-400 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                                    {contact.photoUrl ? (
                                        <img src={`${BASE_URL}${contact.photoUrl}`} alt={contact.nombre} className="w-full h-full object-cover" />
                                    ) : (
                                        '🎂'
                                    )}
                                </div>
                                <div className="flex-1">
                                    <p className="font-bold text-slate-800 group-hover:text-pink-600 transition-colors">
                                        {contact.nombre}
                                    </p>
                                    <p className="text-xs text-slate-500">{contact.institucion || contact.email}</p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
}
