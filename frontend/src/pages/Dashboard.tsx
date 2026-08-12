import {
    Users,
    Mail,
    AlertTriangle,
    CheckCircle,
    Clock,
    ChevronRight,
    FileText,
    Download,
    Activity,
    Calendar,
    Zap,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api/client';
import BirthdayWidget from '../components/BirthdayWidget';
type ListHealthRulesSettings = {
    greenUntilDays: number;
    yellowUntilDays: number;
};

const Dashboard = () => {
    const navigate = useNavigate();
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [sendingReminders, setSendingReminders] = useState(false);
    const [reminderResult, setReminderResult] = useState<any>(null);
    const [healthRules, setHealthRules] = useState<ListHealthRulesSettings>({ greenUntilDays: 45, yellowUntilDays: 75 });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [data, healthRulesData] = await Promise.all([
                    request('/dashboard/stats'),
                    request<ListHealthRulesSettings>('/system-settings/list-health-rules')
                ]);
                setStats(data);
                setHealthRules(healthRulesData);
            } catch (error) {
                console.error('Error fetching dashboard stats:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);


    const handleSendOverdueReminders = async () => {
        setSendingReminders(true);
        setReminderResult(null);
        try {
            const result = await request('/dashboard/reminders/overdue-lists', {
                method: 'POST'
            });
            setReminderResult(result);
        } catch (error) {
            console.error('Error sending reminders:', error);
            setReminderResult({
                error: error instanceof Error ? error.message : 'Error al enviar recordatorios'
            });
        } finally {
            setSendingReminders(false);
        }
    };

    if (loading) return <div className="p-12 text-center text-slate-500 animate-pulse">Cargando panel...</div>;
    if (!stats) return <div className="p-12 text-center text-red-500">Error al cargar datos.</div>;

    const totalHealth = (stats.stats.health?.green || 0) + (stats.stats.health?.yellow || 0) + (stats.stats.health?.red || 0) || 1;
    const reminderStages = stats.stats.reminderStages || { yellowInitial: 0, yellowRepeat: 0, preRed: 0, red: 0 };

    const getReminderBadgeClass = (stage: string) => {
        if (stage === 'Rojo') return 'text-red-600 bg-red-100';
        if (stage === 'Pre-rojo') return 'text-orange-600 bg-orange-100';
        if (stage === 'Amarillo reincidente') return 'text-amber-700 bg-amber-100';
        return 'text-yellow-700 bg-yellow-100';
    };

    return (
        <div className="font-sans text-slate-900 min-h-full animate-fade-in space-y-8">

            {/* ── Header ── */}
            <div className="flex justify-between items-end">
                <div>
                    <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Panel de Control</h2>
                    <p className="text-slate-500 mt-1">Resumen de actualizaciones y actividades del sector.</p>
                </div>
                <span className="text-xs font-bold bg-white text-blue-600 px-4 py-2 rounded-full border border-blue-100 flex items-center gap-2 shadow-sm">
                    <Clock size={14} /> {new Date().toLocaleTimeString()}
                </span>
            </div>

            {/* ── ZONA 1: KPIs Principales ── */}
            <section>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Zap size={12} /> Indicadores clave
                </p>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                    {[
                        { title: 'Total Contactos', value: stats.stats.totalContacts, Icon: Users, color: 'blue', sub: 'Correos unicos en el directorio', route: '/contacts' },
                        { title: 'Listas Vencidas', value: stats.stats.overdueLists, Icon: AlertTriangle, color: 'red', sub: 'Requieren revisión urgente', route: '/lists' },
                        { title: 'Aprobaciones', value: stats.stats.pendingCampaigns, Icon: Mail, color: 'amber', sub: 'Pre-eventos por validar', route: '/admin/approvals' },
                        { title: 'Eventos Activos', value: stats.stats.totalEvents, Icon: CheckCircle, color: 'emerald', sub: 'En curso', route: '/events' },
                    ].map(({ title, value, Icon, color, sub, route }, i) => (
                        <button
                            key={i}
                            onClick={() => navigate(route!)}
                            className="card-3d bg-white p-5 flex items-start gap-4 hover-lift animate-scale-in cursor-pointer text-left w-full transition-all hover:shadow-lg hover:-translate-y-1 active:translate-y-0 border-2 border-transparent hover:border-slate-200 group"
                            style={{ animationDelay: `${i * 60}ms` }}
                        >
                            <div className={`p-3 rounded-xl bg-${color}-50 border border-${color}-100 shrink-0 group-hover:scale-110 transition-transform`}>
                                <Icon size={22} className={`text-${color}-500`} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide truncate">{title}</p>
                                <h3 className="text-3xl font-extrabold text-slate-800 leading-none mt-1">{value ?? '—'}</h3>
                                <p className="text-[11px] text-slate-400 mt-1.5 truncate">{sub}</p>
                            </div>
                            <ChevronRight size={18} className="text-slate-300 shrink-0 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                        </button>
                    ))}
                </div>
            </section>

            {/* ── ZONA 2: Estado de Salud (full width bar) ── */}
            <section className="card-3d bg-white p-6 animate-slide-up" style={{ animationDelay: '80ms' }}>
                <div className="flex items-center justify-between mb-5">
                    <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                        <Activity size={18} className="text-blue-500" /> Estado de Salud Global de Listas
                    </h3>
                    <span className="text-xs font-semibold text-slate-400">{totalHealth} listas en total</span>
                </div>

                {/* Progress bar */}
                <div className="flex h-3 rounded-full overflow-hidden bg-slate-100 mb-5">
                    <div
                        style={{ width: `${(stats.stats.health?.green / totalHealth) * 100}%` }}
                        className="bg-emerald-500 transition-all duration-700"
                    />
                    <div
                        style={{ width: `${(stats.stats.health?.yellow / totalHealth) * 100}%` }}
                        className="bg-amber-400 transition-all duration-700"
                    />
                    <div
                        style={{ width: `${(stats.stats.health?.red / totalHealth) * 100}%` }}
                        className="bg-red-500 transition-all duration-700"
                    />
                </div>

                {/* Legend */}
                <div className="grid grid-cols-3 gap-4">
                    {[
                        { label: 'Al día', count: stats.stats.health?.green || 0, color: 'emerald', desc: `Menos de ${healthRules.greenUntilDays} días` },
                        { label: 'Mantenimiento', count: stats.stats.health?.yellow || 0, color: 'amber', desc: `${healthRules.greenUntilDays} – ${healthRules.yellowUntilDays - 1} días` },
                        { label: 'Crítico', count: stats.stats.health?.red || 0, color: 'red', desc: `${healthRules.yellowUntilDays}+ días` },
                    ].map(({ label, count, color, desc }) => (
                        <div key={label} className={`text-center p-4 rounded-2xl bg-${color}-50 border border-${color}-100`}>
                            <p className={`text-3xl font-extrabold text-${color}-600`}>{count}</p>
                            <p className={`text-[11px] uppercase font-bold text-${color}-500 tracking-wider mt-1`}>{label}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ── ZONA 3: Contenido principal ── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* LEFT: Aprobaciones Pendientes */}
                <div className="lg:col-span-2 space-y-6">
                    <section className="card-3d bg-white overflow-hidden animate-slide-up" style={{ animationDelay: '120ms' }}>
                        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-amber-50/50 to-slate-50">
                            <h3 className="font-bold text-slate-800 flex items-center gap-2 text-base">
                                <Mail className="text-amber-500" size={18} />
                                Aprobaciones Pendientes
                            </h3>
                            <span className="text-xs font-bold bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full">
                                {stats.pendingCampaigns.length} pendientes
                            </span>
                        </div>
                        <div className="divide-y divide-slate-50">
                            {stats.pendingCampaigns.length === 0 ? (
                                <div className="p-10 text-center text-slate-400 text-sm">
                                    <CheckCircle size={32} className="mx-auto mb-3 text-emerald-300" />
                                    No hay pre-eventos pendientes de aprobación.
                                </div>
                            ) : (
                                stats.pendingCampaigns.map((campana: any) => (
                                    <div key={campana.id} className="p-5 hover:bg-slate-50/80 transition-colors flex items-start justify-between gap-4 group">
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-slate-800">{campana.asunto}</h4>
                                            <p className="text-xs text-slate-500 mt-1">
                                                Por <span className="text-slate-700 font-semibold">{campana.creador}</span> · {campana.fechaCreacion}
                                            </p>
                                            <div className="flex flex-wrap gap-1.5 mt-2.5">
                                                {campana.listas.map((lista: string, i: number) => (
                                                    <span key={i} className="text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md border border-blue-100 font-medium">{lista}</span>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="flex gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity items-center">
                                            <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Previsualizar">
                                                <FileText size={18} />
                                            </button>
                                            <button className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl transition-all shadow-sm shadow-emerald-400/30">
                                                Aprobar
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </section>

                    {/* Quick Actions (moved here, below approvals – still visible) */}
                    <section className="card-3d bg-gradient-to-br from-blue-50 to-indigo-100 p-5 animate-slide-up" style={{ animationDelay: '160ms' }}>
                        <h3 className="font-bold mb-4 flex items-center gap-2 text-base text-slate-800">
                            <Download size={18} className="text-blue-600" /> Exportación Rápida
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button className="flex items-center justify-between px-4 py-3 bg-white hover:bg-blue-50 rounded-xl transition-all text-sm font-semibold border-2 border-blue-200 hover:border-blue-300 group shadow-sm">
                                <span className="text-slate-700">Reporte General (.xlsx)</span>
                                <ChevronRight size={16} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
                            </button>
                            <button className="flex items-center justify-between px-4 py-3 bg-white hover:bg-blue-50 rounded-xl transition-all text-sm font-semibold border-2 border-blue-200 hover:border-blue-300 group shadow-sm">
                                <span className="text-slate-700">Lista Cumpleañeros (PDF)</span>
                                <ChevronRight size={16} className="text-slate-400 group-hover:text-blue-600 transition-colors" />
                            </button>
                        </div>
                    </section>
                </div>

                {/* RIGHT: Sidebar */}
                <div className="space-y-6">

                    {/* Próximos Vencimientos */}
                    <section className="card-3d bg-white overflow-hidden animate-slide-up" style={{ animationDelay: '100ms' }}>
                        <div className="p-5 bg-gradient-to-r from-slate-50 to-red-50/30 border-b border-slate-100">
                            <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                                <AlertTriangle size={17} className="text-red-400" /> Próximos Vencimientos
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">Listas que requieren actualización</p>
                        </div>
                        <div className="p-4 space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                                <div className="rounded-xl border border-yellow-200 bg-yellow-50 px-3 py-2">
                                    <p className="text-[11px] font-bold uppercase tracking-wide text-yellow-700">Amarillo inicial</p>
                                    <p className="text-lg font-extrabold text-yellow-800">{reminderStages.yellowInitial || 0}</p>
                                </div>
                                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                                    <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">Amarillo reincidente</p>
                                    <p className="text-lg font-extrabold text-amber-800">{reminderStages.yellowRepeat || 0}</p>
                                </div>
                                <div className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2">
                                    <p className="text-[11px] font-bold uppercase tracking-wide text-orange-700">Pre-rojo</p>
                                    <p className="text-lg font-extrabold text-orange-800">{reminderStages.preRed || 0}</p>
                                </div>
                                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2">
                                    <p className="text-[11px] font-bold uppercase tracking-wide text-red-700">Rojo</p>
                                    <p className="text-lg font-extrabold text-red-800">{reminderStages.red || 0}</p>
                                </div>
                            </div>
                            {stats.overdueLists.length === 0 ? (
                                <p className="text-sm text-slate-400 text-center py-6">Todas las listas están al día ✓</p>
                            ) : (
                                stats.overdueLists.map((lista: any) => (
                                    <div
                                        key={lista.id}
                                        className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors border border-transparent ${lista.reminderStage === 'red'
                                                ? 'hover:bg-red-50 hover:border-red-100'
                                                : lista.reminderStage === 'pre_red'
                                                    ? 'hover:bg-orange-50 hover:border-orange-100'
                                                    : 'hover:bg-amber-50 hover:border-amber-100'
                                            }`}
                                    >
                                        <div className="min-w-0 mr-2">
                                            <p className="text-sm font-bold text-slate-700 truncate">{lista.name}</p>
                                            <p className="text-[11px] text-slate-400 truncate">Resp: {lista.responsable}</p>
                                            <p className="text-[11px] text-slate-400 truncate">{lista.yellowCount} amarillos · {lista.redCount} rojos</p>
                                        </div>
                                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${getReminderBadgeClass(lista.reminderStageLabel)}`}>
                                            {lista.reminderStageLabel}
                                        </span>
                                    </div>
                                ))
                            )}
                            <button
                                onClick={handleSendOverdueReminders}
                                disabled={sendingReminders || stats.overdueLists.length === 0}
                                className="w-full mt-2 py-2.5 text-sm font-bold text-white bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 rounded-xl transition-all shadow-md shadow-blue-400/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {sendingReminders ? 'Enviando recordatorios...' : 'Enviar recordatorios por etapa'}
                            </button>
                            {reminderResult && (
                                <div className={`mt-3 rounded-xl border p-3 text-xs ${reminderResult.error ? 'border-red-200 bg-red-50 text-red-700' : 'border-blue-200 bg-blue-50 text-slate-700'}`}>
                                    {reminderResult.error ? (
                                        <p>{reminderResult.error}</p>
                                    ) : (
                                        <div className="space-y-1">
                                            <p className="font-bold text-slate-800">Resultado del envio</p>
                                            <p>Correos enviados: {reminderResult.sentCount || 0}</p>
                                            <p>Usuarios estandar notificados: {reminderResult.ownerSent?.length || 0}</p>
                                            <p>Admins notificados: {reminderResult.adminSent?.length || 0}</p>
                                            <p>Responsables omitidos: {reminderResult.skippedCount || 0}</p>
                                            <p>Errores: {reminderResult.errorCount || 0}</p>
                                            <p>Listas con atencion requerida: {reminderResult.totalListsNeedingAttention || 0}</p>
                                            {reminderResult.stageCounts && (
                                                <p>Etapas: {reminderResult.stageCounts.yellowInitial || 0} amarillo inicial · {reminderResult.stageCounts.yellowRepeat || 0} amarillo reincidente · {reminderResult.stageCounts.preRed || 0} pre-rojo · {reminderResult.stageCounts.red || 0} rojo</p>
                                            )}
                                            {Array.isArray(reminderResult.missingOwnerLists) && reminderResult.missingOwnerLists.length > 0 && (
                                                <p>Sin responsable: {reminderResult.missingOwnerLists.map((item: any) => item.name).join(', ')}</p>
                                            )}
                                            {Array.isArray(reminderResult.missingOwnerEmailLists) && reminderResult.missingOwnerEmailLists.length > 0 && (
                                                <p>Responsable sin correo: {reminderResult.missingOwnerEmailLists.map((item: any) => item.name).join(', ')}</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Birthday Widget */}
                    <section className="animate-slide-up" style={{ animationDelay: '140ms' }}>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                            <Calendar size={12} /> Próximos Cumpleaños
                        </p>
                        <BirthdayWidget />
                    </section>

                </div>
            </div>

        </div>
    );
};

export default Dashboard;
