import { useState, useEffect } from 'react';
import { request, ApiError } from '../api/client';
import { Check, X, Calendar, FileText, Search, FileSpreadsheet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';

interface Campaign {
    id: number;
    subject: string;
    status: string;
    createdAt: string;
    eventDate?: string;
    creatorId: number;
    _count?: {
        targets: number;
    };
}

export default function AdminApprovals() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [pageMessage, setPageMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const navigate = useNavigate();

    const getActionErrorMessage = (error: unknown, fallback: string) => {
        if (error instanceof ApiError && error.status === 403) {
            return error.message;
        }
        if (error instanceof Error && error.message) {
            return error.message;
        }
        return fallback;
    };

    const fetchPendingCampaigns = async () => {
        try {
            // Use server-side filter for PENDING_APPROVAL status
            const response = await request<any>('/campaigns?status=PENDING_APPROVAL&limit=100');
            setCampaigns(response.campaigns);
        } catch (error) {
            console.error('Error fetching campaigns:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPendingCampaigns();
    }, []);

    const handleApprove = async (id: number) => {
        if (!confirm('¿Estás seguro de aprobar este pre-evento? Si tiene fecha de evento, se creará automáticamente.')) return;
        setPageMessage(null);
        try {
            await request(`/campaigns/${id}/approve`, { method: 'POST' });
            fetchPendingCampaigns();
            setPageMessage({ type: 'success', text: 'Pre-evento aprobado exitosamente.' });
        } catch (error) {
            console.error('Error approving campaign:', error);
            setPageMessage({
                type: 'error',
                text: `${getActionErrorMessage(error, 'No se pudo aprobar el pre-evento.')} Abre "Ver Detalles" para resolver duplicados si aplica.`
            });
        }
    };

    const handleReject = async (id: number) => {
        if (!confirm('¿Estás seguro de rechazar este pre-evento? Volverá a estado Borrador.')) return;
        setPageMessage(null);
        try {
            await request(`/campaigns/${id}/status`, {
                method: 'POST',
                body: JSON.stringify({ status: 'DRAFT' })
            });
            fetchPendingCampaigns();
            setPageMessage({ type: 'success', text: 'Pre-evento regresado a borrador.' });
        } catch (error) {
            console.error('Error rejecting campaign:', error);
            setPageMessage({ type: 'error', text: getActionErrorMessage(error, 'No se pudo rechazar el pre-evento.') });
        }
    };

    const filteredCampaigns = campaigns.filter(c =>
        c.subject.toUpperCase().includes(search.toUpperCase())
    );

    const handleExportExcel = () => {
        const data = filteredCampaigns.map(c => ({
            Asunto: c.subject,
            Solicitado: new Date(c.createdAt).toLocaleDateString(),
            'Fecha del Evento': c.eventDate ? new Date(c.eventDate).toLocaleDateString() : 'No aplica'
        }));
        exportToExcel(data, `Aprobaciones_${new Date().toISOString().split('T')[0]}`);
    };

    const handleExportPDF = () => {
        const headers = ['Asunto', 'Solicitado', 'Fecha del Evento'];
        const data = filteredCampaigns.map(c => [
            c.subject,
            new Date(c.createdAt).toLocaleDateString(),
            c.eventDate ? new Date(c.eventDate).toLocaleDateString() : 'No aplica'
        ]);
        exportToPDF('Pre-eventos Pendientes de Aprobación', headers, data, `Aprobaciones_${new Date().toISOString().split('T')[0]}`);
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Cargando solicitudes...</div>;

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {pageMessage && (
                <div className={`rounded-2xl border p-4 text-sm ${pageMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                    {pageMessage.text}
                </div>
            )}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Aprobación de Pre-eventos</h1>
                    <p className="text-slate-500">Revisa y aprueba los pre-eventos solicitados antes de que se conviertan en eventos.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={handleExportExcel}
                        title="Exportar a Excel"
                        className="bg-white hover:bg-emerald-50 text-emerald-600 border border-slate-200 p-2.5 rounded-xl transition-all shadow-sm"
                    >
                        <FileSpreadsheet size={20} />
                    </button>
                    <button
                        onClick={handleExportPDF}
                        title="Exportar a PDF"
                        className="bg-white hover:bg-red-50 text-red-600 border border-slate-200 p-2.5 rounded-xl transition-all shadow-sm"
                    >
                        <FileText size={20} />
                    </button>
                </div>
            </div>

            {/* Search */}
            <div className="card-3d p-4 bg-white mb-6">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-500" size={20} />
                    <input
                        type="text"
                        placeholder="Buscar aprobaciones..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full box-border pl-12 pr-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-0 focus:border-blue-500 focus:bg-white outline-none transition-all font-medium text-slate-700 hover:border-slate-200"
                    />
                </div>
            </div>

            {filteredCampaigns.length === 0 ? (
                <div className="bg-white p-12 rounded-xl shadow-sm border border-slate-200 text-center">
                    <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Check size={32} />
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 mb-2">¡Todo al día!</h3>
                    <p className="text-slate-500">No hay pre-eventos pendientes de aprobación en este momento.</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {filteredCampaigns.map(campaign => (
                        <div key={campaign.id} className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                            <div className="flex-1 space-y-2">
                                <div className="flex items-center gap-2">
                                    <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs font-bold rounded-full uppercase tracking-wide">
                                        Pendiente
                                    </span>
                                    <span className="text-xs text-slate-400">
                                        Solicitado el {new Date(campaign.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                                <h3 className="text-lg font-bold text-slate-800">{campaign.subject}</h3>

                                {campaign.eventDate && (
                                    <div className="flex items-center gap-2 text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg w-fit">
                                        <Calendar size={16} />
                                        <span className="text-sm font-medium">
                                            Propuesta de Evento: {new Date(campaign.eventDate).toLocaleString()}
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center gap-3 w-full md:w-auto">
                                <button
                                    onClick={() => navigate(`/campaigns/${campaign.id}`)}
                                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors text-sm font-medium flex items-center gap-2"
                                >
                                    <FileText size={16} />
                                    Ver Detalles
                                </button>
                                <button
                                    onClick={() => handleReject(campaign.id)}
                                    className="px-4 py-2 text-red-600 hover:bg-red-50 border border-red-200 hover:border-red-300 rounded-lg transition-colors text-sm font-medium flex items-center gap-2"
                                >
                                    <X size={16} />
                                    Rechazar
                                </button>
                                <button
                                    onClick={() => handleApprove(campaign.id)}
                                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors text-sm font-bold shadow-sm shadow-green-600/20 flex items-center gap-2"
                                >
                                    <Check size={16} />
                                    Aprobar
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
