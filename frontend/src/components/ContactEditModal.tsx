import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, Clock, User, Phone, Building, Tag, MapPin, CalendarDays, Briefcase } from 'lucide-react';
import { request } from '../api/client';
import ContactChannelsEditor, { buildInitialEmails, buildInitialPhones } from './ContactChannelsEditor';
import type { EditableContactEmail, EditableContactPhone } from './ContactChannelsEditor';

interface Contact {
    id: number;
    nombres: string;
    primerApellido: string;
    segundoApellido?: string;
    email: string;
    cargo: string;
    institucion: string;
    celular: string;
    telefonoOficina?: string;
    rubro?: string;
    titulo?: string;
    cumpleanos?: string;
    asistente?: string;
    emailAsistente?: string;
    municipio?: string;
    estado?: string;
    periodo?: string;
    contactEmails?: Array<{ email: string; label?: string; isPrimary?: boolean }>;
    contactPhones?: Array<{ number: string; type?: string; isPrimary?: boolean }>;
}

interface HistoryEntry {
    id: number;
    fieldName: string;
    oldValue: string | null;
    newValue: string | null;
    changeDate: string;
    comment: string | null;
}

interface ContactEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    contact: Contact;
    listId: number;
    listCargo?: string;
    onSave: (lastComment: string, updatedData: Partial<Contact>, listMemberCargo?: string) => Promise<void>;
}

export default function ContactEditModal({ isOpen, onClose, contact, listCargo, onSave }: ContactEditModalProps) {
    const [formData, setFormData] = useState<Partial<Contact>>({ ...contact });
    const [memberCargo, setMemberCargo] = useState(listCargo || '');
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [showHistory, setShowHistory] = useState(false);
    const [contactEmails, setContactEmails] = useState<EditableContactEmail[]>(buildInitialEmails(contact));
    const [contactPhones, setContactPhones] = useState<EditableContactPhone[]>(buildInitialPhones(contact));

    useEffect(() => {
        if (isOpen) {
            setFormData({ ...contact });
            setMemberCargo(listCargo || '');
            setComment('');
            setContactEmails(buildInitialEmails(contact));
            setContactPhones(buildInitialPhones(contact));
            fetchHistory();
        }
    }, [isOpen, contact, listCargo]);

    const fetchHistory = async () => {
        try {
            const data = await request<HistoryEntry[]>(`/lists/members/${contact.id}/history`);
            setHistory(data);
        } catch (error) {
            console.error('Error fetching history:', error);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onSave(comment, {
                ...formData,
                email: contactEmails.find((item) => item.isPrimary)?.email || '',
                celular: contactPhones.find((item) => item.type === 'CELULAR')?.number || contactPhones.find((item) => item.isPrimary)?.number || '',
                telefonoOficina: contactPhones.find((item) => item.type === 'OFICINA')?.number || '',
                contactEmails,
                contactPhones
            }, memberCargo);
            onClose();
        } catch (error) {
            alert('Error al guardar los cambios');
        } finally {
            setLoading(false);
        }
    };

    const fieldLabels: Record<string, string> = {
        titulo: 'Título',
        nombres: 'Nombres',
        primerApellido: 'Primer Apellido',
        segundoApellido: 'Segundo Apellido',
        cargo: 'Cargo',
        institucion: 'Institución',
        email: 'Email',
        celular: 'Celular',
        telefonoOficina: 'Teléfono Oficina',
        rubro: 'Rubro',
        cumpleanos: 'Cumpleaños',
        asistente: 'Asistente',
        emailAsistente: 'Email Asistente',
        municipio: 'Municipio',
        estado: 'Estado',
        periodo: 'Periodo'
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl relative z-10 overflow-hidden flex flex-col max-h-[92vh]"
                    >
                        {/* Header */}
                        <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/30 flex justify-between items-center">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800">Verificar y Editar Contacto</h2>
                                <p className="text-sm text-slate-500">Actualiza los datos y registra la verificación</p>
                            </div>
                            <button
                                onClick={() => setShowHistory(!showHistory)}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${showHistory ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                            >
                                <Clock size={16} />
                                {showHistory ? 'Ocultar Historial' : 'Ver Historial'}
                            </button>
                        </div>

                        <div className="flex flex-1 overflow-hidden">
                            {/* Main Form */}
                            <form onSubmit={handleSave} className="flex-1 min-h-0 flex flex-col">
                                <div className="flex-1 overflow-y-auto p-7 lg:p-8">
                                {/* Cargo en esta lista — destacado arriba */}
                                <div className="mb-8 p-5 bg-blue-50 border border-blue-200 rounded-2xl shadow-sm">
                                    <label className="block text-xs font-bold text-blue-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                        <Tag size={13} /> Cargo en esta Lista
                                    </label>
                                    <input
                                        type="text"
                                        value={memberCargo}
                                        onChange={(e) => setMemberCargo(e.target.value)}
                                        placeholder="Cargo específico en esta lista..."
                                        className="w-full px-3 py-2.5 border border-blue-200 bg-white rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium"
                                    />
                                    <p className="text-[10px] text-blue-500 mt-1">Este cargo se usa en invitaciones. El cargo global del contacto se edita abajo.</p>
                                </div>

                                <div className="space-y-8">
                                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                        <section className="min-w-0 rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <User size={13} /> Datos Personales
                                            </h3>
                                            <div className="grid grid-cols-1 gap-5">
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Título</label>
                                                    <input
                                                        type="text"
                                                        value={formData.titulo || ''}
                                                        onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Nombres</label>
                                                    <input
                                                        type="text"
                                                        value={formData.nombres || ''}
                                                        onChange={(e) => setFormData({ ...formData, nombres: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 gap-5">
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Primer Apellido</label>
                                                    <input
                                                        type="text"
                                                        value={formData.primerApellido || ''}
                                                        onChange={(e) => setFormData({ ...formData, primerApellido: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Segundo Apellido</label>
                                                    <input
                                                        type="text"
                                                        value={formData.segundoApellido || ''}
                                                        onChange={(e) => setFormData({ ...formData, segundoApellido: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                            </div>
                                        </section>

                                        <section className="min-w-0 rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <Briefcase size={13} /> Cargo e Institución
                                            </h3>
                                            <div className="grid grid-cols-1 gap-5">
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Cargo Global</label>
                                                    <input
                                                        type="text"
                                                        value={formData.cargo || ''}
                                                        onChange={(e) => setFormData({ ...formData, cargo: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Rubro</label>
                                                    <input
                                                        type="text"
                                                        value={formData.rubro || ''}
                                                        onChange={(e) => setFormData({ ...formData, rubro: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                            </div>
                                            <div className="min-w-0">
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Institución</label>
                                                <input
                                                    type="text"
                                                    value={formData.institucion || ''}
                                                    onChange={(e) => setFormData({ ...formData, institucion: e.target.value })}
                                                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                />
                                            </div>
                                        </section>

                                        <section className="min-w-0 rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40 xl:col-span-2">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <Phone size={13} /> Medios de Contacto
                                            </h3>
                                            <ContactChannelsEditor
                                                emails={contactEmails}
                                                phones={contactPhones}
                                                onEmailsChange={setContactEmails}
                                                onPhonesChange={setContactPhones}
                                            />
                                            <div className="grid grid-cols-1 gap-5">
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Cumpleaños</label>
                                                    <input
                                                        type="date"
                                                        value={formData.cumpleanos ? new Date(formData.cumpleanos).toISOString().split('T')[0] : ''}
                                                        onChange={(e) => setFormData({ ...formData, cumpleanos: e.target.value || undefined })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                                <div className="min-w-0 text-xs text-slate-500 rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center">
                                                    El primer correo marcado como principal seguirá siendo la llave compatible con campañas, cumpleaños y deduplicación.
                                                </div>
                                            </div>
                                        </section>

                                        <section className="min-w-0 rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <Building size={13} /> Asistente
                                            </h3>
                                            <div className="grid grid-cols-1 gap-5">
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Asistente</label>
                                                    <input
                                                        type="text"
                                                        value={formData.asistente || ''}
                                                        onChange={(e) => setFormData({ ...formData, asistente: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Email del Asistente</label>
                                                    <input
                                                        type="email"
                                                        value={formData.emailAsistente || ''}
                                                        onChange={(e) => setFormData({ ...formData, emailAsistente: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                            </div>
                                        </section>

                                        <section className="min-w-0 rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <MapPin size={13} /> Ubicación y Periodo
                                            </h3>
                                            <div className="grid grid-cols-1 gap-5">
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Municipio</label>
                                                    <input
                                                        type="text"
                                                        value={formData.municipio || ''}
                                                        onChange={(e) => setFormData({ ...formData, municipio: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Estado</label>
                                                    <input
                                                        type="text"
                                                        value={formData.estado || ''}
                                                        onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                                                        className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                    />
                                                </div>
                                            </div>
                                            <div className="min-w-0">
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Periodo</label>
                                                <input
                                                    type="text"
                                                    value={formData.periodo || ''}
                                                    onChange={(e) => setFormData({ ...formData, periodo: e.target.value })}
                                                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                                />
                                            </div>
                                        </section>

                                        <section className="min-w-0 rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <CalendarDays size={13} /> Fecha Especial
                                            </h3>
                                            <p className="text-xs text-slate-500">El cumpleaños ya se puede actualizar junto al bloque de contacto para tenerlo a la mano durante la llamada.</p>
                                        </section>
                                    </div>

                                    <section className="rounded-2xl border border-emerald-200 p-5 space-y-4 bg-emerald-50/40">
                                        <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-2">
                                            <Tag size={13} /> Nota de Verificación
                                        </h3>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-500 mb-1.5">Comentario sobre la actualización</label>
                                            <textarea
                                                rows={5}
                                                value={comment}
                                                onChange={(e) => setComment(e.target.value)}
                                                placeholder="Ej: Se confirmó cargo por teléfono, sin cambios en celular."
                                                className="w-full px-3 py-2.5 border border-emerald-200 bg-white rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm resize-none"
                                            />
                                        </div>
                                    </section>
                                </div>

                                </div>

                                <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white/95 backdrop-blur-sm sticky bottom-0">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="px-6 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-semibold"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={loading}
                                        className="bg-blue-600 text-white px-8 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition-all flex items-center gap-2 shadow-lg shadow-blue-500/20 disabled:opacity-50"
                                    >
                                        <Save size={18} />
                                        {loading ? 'Guardando...' : 'Confirmar Verificación'}
                                    </button>
                                </div>
                            </form>

                            {/* History Sidebar */}
                            <AnimatePresence>
                                {showHistory && (
                                    <motion.div
                                        initial={{ width: 0, opacity: 0 }}
                                        animate={{ width: 350, opacity: 1 }}
                                        exit={{ width: 0, opacity: 0 }}
                                        className="border-l border-slate-100 bg-slate-50/50 flex flex-col"
                                    >
                                        <div className="p-4 border-b border-slate-100 bg-white">
                                            <h3 className="font-bold text-slate-700 flex items-center gap-2">
                                                <Clock size={16} /> Historial de Cambios
                                            </h3>
                                        </div>
                                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                            {history.length === 0 ? (
                                                <div className="text-center py-10 text-slate-400">
                                                    <p className="text-sm">No hay cambios registrados</p>
                                                </div>
                                            ) : (
                                                history.map((entry) => (
                                                    <div key={entry.id} className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm space-y-2">
                                                        <div className="flex justify-between items-start">
                                                            <span className="text-[10px] font-bold text-blue-600 uppercase bg-blue-50 px-1.5 py-0.5 rounded">
                                                                {fieldLabels[entry.fieldName] || entry.fieldName}
                                                            </span>
                                                            <span className="text-[10px] text-slate-400">
                                                                {new Date(entry.changeDate).toLocaleDateString()}
                                                            </span>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                                                            <div className="text-slate-400">
                                                                <div className="font-bold">Anterior:</div>
                                                                <div className="truncate italic">{entry.oldValue || '(Vacío)'}</div>
                                                            </div>
                                                            <div className="text-slate-600">
                                                                <div className="font-bold text-blue-600">Nuevo:</div>
                                                                <div className="truncate font-medium">{entry.newValue || '(Vacío)'}</div>
                                                            </div>
                                                        </div>
                                                        {entry.comment && (
                                                            <div className="mt-2 text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded italic">
                                                                "{entry.comment}"
                                                            </div>
                                                        )}
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
