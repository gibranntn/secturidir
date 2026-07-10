import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { request } from '../api/client';
import {
    ArrowLeft, Save, Shield, User, CheckSquare, Square,
    Users, List, Mail, Calendar, BarChart2, FileCheck, Settings
} from 'lucide-react';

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

export default function UserEdit() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'STANDARD',
        permissions: [] as string[]
    });
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const data = await request<any>(`/users/${id}`);
                setFormData({
                    name: data.name,
                    email: data.email,
                    password: '',
                    role: data.role,
                    permissions: data.permissions ? JSON.parse(data.permissions) : []
                });
            } catch (error: any) {
                console.error('Error fetching user:', error);
                setLoading(false);
                setFormData(prev => ({ ...prev, error: error.message } as any));
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchUser();
    }, [id, navigate]);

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
            const payload: any = { ...formData };
            if (!payload.password) delete payload.password;

            await request(`/users/${id}`, {
                method: 'PUT',
                body: JSON.stringify(payload)
            });
            navigate('/users');
        } catch (error) {
            console.error('Error updating user:', error);
            alert('Error al actualizar usuario');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-12 text-center text-slate-500">Cargando...</div>;
    if ((formData as any).error) return (
        <div className="p-12 text-center">
            <div className="text-red-500 mb-4">Error: {(formData as any).error}</div>
            <button onClick={() => navigate('/users')} className="text-blue-600 hover:underline">Volver</button>
        </div>
    );

    const totalPerms = PERMISSION_GROUPS.flatMap(g => g.perms).length;
    const selectedCount = formData.permissions.length;

    return (
        <div className="max-w-3xl mx-auto space-y-6 pb-10">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate('/users')} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Editar Usuario</h1>
                    <p className="text-sm text-slate-500">Ajusta permisos y acceso del usuario</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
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
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Correo Electrónico</label>
                            <input
                                type="email" required
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                            />
                        </div>
                        <div className="md:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">Contraseña (Opcional)</label>
                            <input
                                type="password"
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                placeholder="Deja en blanco para conservar la actual"
                            />
                        </div>
                    </div>
                </section>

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
                </section>

                {formData.role === 'STANDARD' && (
                    <section className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-5">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                            <div>
                                <h2 className="font-bold text-slate-700 text-sm uppercase tracking-wider">Permisos del Usuario</h2>
                                <p className="text-xs text-slate-400 mt-1">{selectedCount} de {totalPerms} permisos seleccionados</p>
                            </div>
                            <div className="flex gap-2">
                                <button type="button" onClick={selectAll} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors flex items-center gap-1.5">
                                    <CheckSquare size={14} /> Todo
                                </button>
                                <button type="button" onClick={clearAll} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors flex items-center gap-1.5">
                                    <Square size={14} /> Limpiar
                                </button>
                            </div>
                        </div>

                        <div className="grid gap-4">
                            {PERMISSION_GROUPS.map(group => {
                                const Icon = group.icon;
                                const colors = COLOR_MAP[group.color];
                                const selectedInGroup = group.perms.filter(p => formData.permissions.includes(p.id)).length;
                                const allSelected = selectedInGroup === group.perms.length;

                                return (
                                    <div key={group.label} className={`rounded-2xl border ${colors.border} ${colors.bg} p-4 space-y-4`}>
                                        <div className="flex items-center justify-between flex-wrap gap-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-2.5 rounded-xl bg-white shadow-sm ${colors.text}`}>
                                                    <Icon size={18} />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-slate-800">{group.label}</h3>
                                                    <p className="text-xs text-slate-500">{selectedInGroup} / {group.perms.length} activos</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => toggleGroup(group)}
                                                className={`text-xs font-bold px-3 py-1.5 rounded-lg border bg-white transition-colors ${allSelected ? colors.badge : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                                            >
                                                {allSelected ? 'Quitar grupo' : 'Activar grupo'}
                                            </button>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            {group.perms.map(perm => {
                                                const active = formData.permissions.includes(perm.id);
                                                return (
                                                    <label key={perm.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${active ? 'bg-white border-slate-300 shadow-sm' : 'border-transparent hover:bg-white/70'}`}>
                                                        <input
                                                            type="checkbox"
                                                            checked={active}
                                                            onChange={() => togglePermission(perm.id)}
                                                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                        <span className="text-sm text-slate-700 font-medium">{perm.label}</span>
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

                <div className="flex justify-end pt-4">
                    <button
                        type="submit"
                        disabled={submitting}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors disabled:opacity-50"
                    >
                        <Save size={20} />
                        {submitting ? 'Guardando...' : 'Actualizar Usuario'}
                    </button>
                </div>
            </form>
        </div>
    );
}
