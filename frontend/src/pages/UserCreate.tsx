import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api/client';
import {
    ArrowLeft, Save, Shield, User, CheckSquare, Square,
    Users, List, Mail, Calendar, BarChart2, FileCheck, Settings
} from 'lucide-react';

// ─── Permission Definition ────────────────────────────────────────────────────
interface PermGroup {
    label: string;
    icon: any;
    color: string;
    perms: { id: string; label: string }[];
}

const PERMISSION_GROUPS: PermGroup[] = [
    {
        label: 'Contactos',
        icon: Users,
        color: 'blue',
        perms: [
            { id: 'VIEW_CONTACTS', label: 'Ver contactos' },
            { id: 'MANAGE_CONTACTS', label: 'Crear / Editar contactos' },
            { id: 'DELETE_CONTACTS', label: 'Eliminar contactos' },
            { id: 'IMPORT_CONTACTS', label: 'Importar contactos (Excel)' },
            { id: 'EXPORT_CONTACTS', label: 'Exportar contactos' },
        ],
    },
    {
        label: 'Listas',
        icon: List,
        color: 'indigo',
        perms: [
            { id: 'VIEW_LISTS', label: 'Ver listas' },
            { id: 'MANAGE_LISTS', label: 'Crear / Editar listas' },
            { id: 'DELETE_LISTS', label: 'Eliminar listas' },
            { id: 'VERIFY_MEMBERS', label: 'Verificar / Actualizar miembros' },
        ],
    },
    {
        label: 'Pre-eventos',
        icon: Mail,
        color: 'amber',
        perms: [
            { id: 'VIEW_CAMPAIGNS', label: 'Ver pre-eventos' },
            { id: 'MANAGE_CAMPAIGNS', label: 'Crear / Editar pre-eventos' },
            { id: 'APPROVE_CAMPAIGNS', label: 'Aprobar pre-eventos' },
            { id: 'SEND_CAMPAIGNS', label: 'Enviar pre-eventos' },
        ],
    },
    {
        label: 'Eventos',
        icon: Calendar,
        color: 'emerald',
        perms: [
            { id: 'VIEW_EVENTS', label: 'Ver eventos' },
            { id: 'MANAGE_EVENTS', label: 'Crear / Editar eventos' },
            { id: 'MANAGE_GUESTS', label: 'Gestionar confirmaciones de invitados' },
        ],
    },
    {
        label: 'Reportes',
        icon: BarChart2,
        color: 'violet',
        perms: [
            { id: 'VIEW_DASHBOARD', label: 'Ver panel de control' },
            { id: 'EXPORT_REPORTS', label: 'Exportar reportes' },
        ],
    },
    {
        label: 'Aprobaciones',
        icon: FileCheck,
        color: 'rose',
        perms: [
            { id: 'VIEW_APPROVALS', label: 'Ver solicitudes de aprobación' },
            { id: 'MANAGE_APPROVALS', label: 'Gestionar aprobaciones' },
        ],
    },
    {
        label: 'Administración',
        icon: Settings,
        color: 'slate',
        perms: [
            { id: 'VIEW_USERS', label: 'Ver usuarios del sistema' },
            { id: 'MANAGE_USERS', label: 'Crear / Editar usuarios' },
        ],
    },
];

const COLOR_MAP: Record<string, { bg: string; border: string; text: string; badge: string }> = {
    blue: { bg: 'bg-blue-50', border: 'border-blue-100', text: 'text-blue-600', badge: 'bg-blue-100 text-blue-700' },
    indigo: { bg: 'bg-indigo-50', border: 'border-indigo-100', text: 'text-indigo-600', badge: 'bg-indigo-100 text-indigo-700' },
    amber: { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-600', badge: 'bg-amber-100 text-amber-700' },
    emerald: { bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-600', badge: 'bg-emerald-100 text-emerald-700' },
    violet: { bg: 'bg-violet-50', border: 'border-violet-100', text: 'text-violet-600', badge: 'bg-violet-100 text-violet-700' },
    rose: { bg: 'bg-rose-50', border: 'border-rose-100', text: 'text-rose-600', badge: 'bg-rose-100 text-rose-700' },
    slate: { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-600', badge: 'bg-slate-200 text-slate-700' },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function UserCreate() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'STANDARD',
        permissions: [] as string[],
    });
    const [submitting, setSubmitting] = useState(false);

    const togglePermission = (permId: string) => {
        setFormData(prev => ({
            ...prev,
            permissions: prev.permissions.includes(permId)
                ? prev.permissions.filter(p => p !== permId)
                : [...prev.permissions, permId],
        }));
    };

    const toggleGroup = (group: PermGroup) => {
        const groupIds = group.perms.map(p => p.id);
        const allOn = groupIds.every(id => formData.permissions.includes(id));
        setFormData(prev => ({
            ...prev,
            permissions: allOn
                ? prev.permissions.filter(p => !groupIds.includes(p))
                : [...new Set([...prev.permissions, ...groupIds])],
        }));
    };

    const selectAll = () => {
        const allIds = PERMISSION_GROUPS.flatMap(g => g.perms.map(p => p.id));
        setFormData(prev => ({ ...prev, permissions: allIds }));
    };

    const clearAll = () => {
        setFormData(prev => ({ ...prev, permissions: [] }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            await request('/users', {
                method: 'POST',
                body: JSON.stringify(formData),
            });
            navigate('/users');
        } catch (error) {
            alert('Error al crear usuario');
        } finally {
            setSubmitting(false);
        }
    };

    const totalPerms = PERMISSION_GROUPS.flatMap(g => g.perms).length;
    const selectedCount = formData.permissions.length;

    return (
        <div className="max-w-3xl mx-auto space-y-6 pb-10">
            {/* Header */}
            <div className="flex items-center gap-4">
                <button onClick={() => navigate('/users')} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Nuevo Usuario</h1>
                    <p className="text-sm text-slate-500">Configura el acceso y permisos del usuario</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* ─ Datos básicos ─ */}
                <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
                    <h2 className="font-bold text-slate-700 text-sm uppercase tracking-wider pb-2 border-b border-slate-100">
                        Datos del Usuario
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre Completo</label>
                            <input
                                type="text" required
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                placeholder="Ej. Juan García"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
                            <input
                                type="email" required
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                placeholder="usuario@dominio.com"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña</label>
                            <input
                                type="password" required
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                placeholder="Mínimo 8 caracteres"
                            />
                        </div>
                    </div>
                </section>

                {/* ─ Tipo de rol ─ */}
                <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-4">
                    <h2 className="font-bold text-slate-700 text-sm uppercase tracking-wider pb-2 border-b border-slate-100">
                        Tipo de Acceso
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className={`cursor-pointer p-4 rounded-xl border-2 flex items-center gap-3 transition-all ${formData.role === 'STANDARD' ? 'bg-blue-50 border-blue-400 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}>
                            <input type="radio" name="role" value="STANDARD" className="hidden"
                                checked={formData.role === 'STANDARD'}
                                onChange={e => setFormData({ ...formData, role: e.target.value, permissions: [] })} />
                            <div className="p-2.5 bg-blue-100 rounded-xl">
                                <User size={20} className="text-blue-600" />
                            </div>
                            <div>
                                <span className="block font-bold text-slate-800">Estándar</span>
                                <span className="text-xs text-slate-500">Permisos configurables por módulo</span>
                            </div>
                        </label>

                        <label className={`cursor-pointer p-4 rounded-xl border-2 flex items-center gap-3 transition-all ${formData.role === 'ADMIN' ? 'bg-purple-50 border-purple-400 shadow-sm' : 'border-slate-200 hover:border-slate-300'}`}>
                            <input type="radio" name="role" value="ADMIN" className="hidden"
                                checked={formData.role === 'ADMIN'}
                                onChange={e => setFormData({ ...formData, role: e.target.value, permissions: [] })} />
                            <div className="p-2.5 bg-purple-100 rounded-xl">
                                <Shield size={20} className="text-purple-600" />
                            </div>
                            <div>
                                <span className="block font-bold text-slate-800">Administrador</span>
                                <span className="text-xs text-slate-500">Acceso total al sistema</span>
                            </div>
                        </label>
                    </div>

                    {formData.role === 'ADMIN' && (
                        <div className="flex items-center gap-2 p-3 bg-purple-50 border border-purple-100 rounded-xl text-sm text-purple-700">
                            <Shield size={16} />
                            El administrador tiene acceso completo a todas las funciones del sistema. No requiere configurar permisos individuales.
                        </div>
                    )}
                </section>

                {/* ─ Permisos (solo Estándar) ─ */}
                {formData.role === 'STANDARD' && (
                    <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-5">
                        {/* Header + actions */}
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                            <div>
                                <h2 className="font-bold text-slate-700 text-sm uppercase tracking-wider">Permisos por Módulo</h2>
                                <p className="text-xs text-slate-400 mt-0.5">{selectedCount} de {totalPerms} permisos seleccionados</p>
                            </div>
                            <div className="flex gap-2">
                                <button type="button" onClick={selectAll}
                                    className="text-xs font-bold px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-1">
                                    <CheckSquare size={13} /> Todos
                                </button>
                                <button type="button" onClick={clearAll}
                                    className="text-xs font-bold px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors flex items-center gap-1">
                                    <Square size={13} /> Ninguno
                                </button>
                            </div>
                        </div>

                        {/* Progress bar */}
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-300"
                                style={{ width: `${(selectedCount / totalPerms) * 100}%` }}
                            />
                        </div>

                        {/* Permission groups */}
                        <div className="space-y-4">
                            {PERMISSION_GROUPS.map(group => {
                                const groupIds = group.perms.map(p => p.id);
                                const selectedInGroup = groupIds.filter(id => formData.permissions.includes(id)).length;
                                const allSelected = selectedInGroup === groupIds.length;
                                const c = COLOR_MAP[group.color];
                                const IconComp = group.icon;

                                return (
                                    <div key={group.label} className={`rounded-xl border ${c.border} overflow-hidden`}>
                                        {/* Group header */}
                                        <div className={`${c.bg} px-4 py-3 flex items-center justify-between`}>
                                            <div className="flex items-center gap-2">
                                                <IconComp size={16} className={c.text} />
                                                <span className="font-bold text-slate-700 text-sm">{group.label}</span>
                                                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${c.badge}`}>
                                                    {selectedInGroup}/{groupIds.length}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => toggleGroup(group)}
                                                className={`text-[11px] font-bold px-3 py-1 rounded-lg transition-colors ${allSelected
                                                    ? 'bg-white/80 text-slate-600 hover:bg-white'
                                                    : `bg-white/80 ${c.text} hover:bg-white`
                                                    }`}
                                            >
                                                {allSelected ? 'Desmarcar todo' : 'Marcar todo'}
                                            </button>
                                        </div>

                                        {/* Permissions grid */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-white">
                                            {group.perms.map((perm, i) => {
                                                const isChecked = formData.permissions.includes(perm.id);
                                                return (
                                                    <label
                                                        key={perm.id}
                                                        className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors select-none ${isChecked ? `${c.bg}` : 'hover:bg-slate-50'
                                                            } ${i >= 2 ? 'border-t border-slate-100 sm:border-t-0' : ''}`}
                                                    >
                                                        <div className={`w-5 h-5 rounded flex items-center justify-center border-2 transition-colors shrink-0 ${isChecked
                                                            ? `border-${group.color}-500 bg-${group.color}-500`
                                                            : 'border-slate-300 bg-white'
                                                            }`}>
                                                            {isChecked && (
                                                                <svg viewBox="0 0 10 8" className="w-3 h-3 fill-white">
                                                                    <path d="M1 4l3 3 5-6" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                                                                </svg>
                                                            )}
                                                        </div>
                                                        <input
                                                            type="checkbox"
                                                            className="hidden"
                                                            checked={isChecked}
                                                            onChange={() => togglePermission(perm.id)}
                                                        />
                                                        <span className={`text-sm ${isChecked ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>
                                                            {perm.label}
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* ─ Footer / Submit ─ */}
                <div className="flex justify-between items-center bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
                    <button
                        type="button"
                        onClick={() => navigate('/users')}
                        className="px-5 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-semibold text-sm"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 text-sm"
                    >
                        <Save size={18} />
                        {submitting ? 'Guardando...' : 'Crear Usuario'}
                    </button>
                </div>
            </form>
        </div>
    );
}
