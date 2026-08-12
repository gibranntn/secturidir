import { useState, useEffect } from 'react';
import { request, ApiError } from '../api/client';
import { Plus, Search, Mail, FileText, Send, CheckCircle, Clock, FileSpreadsheet } from 'lucide-react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';

interface Campaign {
    id: number;
    subject: string;
    status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'SENT';
    createdAt: string;
    _count?: {
        targets: number;
    };
}

import DeleteModal from '../components/DeleteModal';

export default function CampaignsIndex() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [pageMessage, setPageMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const navigate = useNavigate();

    // Delete Modal State
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<{ id: number; subject: string } | null>(null);

    const getActionErrorMessage = (error: unknown, fallback: string) => {
        if (error instanceof ApiError && error.status === 403) {
            return error.message;
        }
        if (error instanceof Error && error.message) {
            return error.message;
        }
        return fallback;
    };

    const fetchCampaigns = async () => {
        setLoading(true);
        try {
            const data = await request<any>(`/campaigns?search=${search}`);
            setCampaigns(data.campaigns);
        } catch (error) {
            console.error('Error fetching campaigns:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCampaigns();
    }, [search]);

    const handleDeleteClick = (e: React.MouseEvent, campaign: Campaign) => {
        e.preventDefault();
        e.stopPropagation();
        setItemToDelete({ id: campaign.id, subject: campaign.subject });
        setDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;
        setPageMessage(null);
        try {
            await request(`/campaigns/${itemToDelete.id}`, { method: 'DELETE' });
            fetchCampaigns();
            setPageMessage({ type: 'success', text: 'Pre-evento eliminado correctamente.' });
        } catch (error) {
            setPageMessage({ type: 'error', text: getActionErrorMessage(error, 'No se pudo eliminar el pre-evento.') });
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'DRAFT':
                return <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 flex items-center gap-1.5 border border-slate-200 shadow-sm"><FileText size={12} /> Borrador</span>;
            case 'PENDING_APPROVAL':
                return <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-amber-50 to-orange-50 text-amber-700 flex items-center gap-1.5 border border-amber-200 shadow-sm"><Clock size={12} /> Pendiente</span>;
            case 'APPROVED':
                return <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-green-50 to-emerald-50 text-green-700 flex items-center gap-1.5 border border-green-200 shadow-sm"><CheckCircle size={12} /> Aprobada</span>;
            case 'SENT':
                return <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 flex items-center gap-1.5 border border-blue-200 shadow-sm"><Send size={12} /> Enviada</span>;
            default:
                return <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200 shadow-sm">{status}</span>;
        }
    };

    const handleExportExcel = () => {
        const data = campaigns.map(c => ({
            Asunto: c.subject,
            Estado: c.status === 'DRAFT' ? 'Borrador' :
                c.status === 'PENDING_APPROVAL' ? 'Pendiente' :
                    c.status === 'APPROVED' ? 'Aprobada' : 'Enviada',
            Fecha_Creación: format(new Date(c.createdAt), 'dd MMM yyyy HH:mm', { locale: es })
        }));
        exportToExcel(data, `Pre_eventos_${new Date().toISOString().split('T')[0]}`);
    };

    const handleExportPDF = () => {
        const headers = ['Asunto', 'Estado', 'Fecha Creación'];
        const data = campaigns.map(c => [
            c.subject,
            c.status === 'DRAFT' ? 'Borrador' :
                c.status === 'PENDING_APPROVAL' ? 'Pendiente' :
                    c.status === 'APPROVED' ? 'Aprobada' : 'Enviada',
            format(new Date(c.createdAt), 'dd MMM yyyy HH:mm', { locale: es })
        ]);
        exportToPDF('Registro de Pre-eventos', headers, data, `Pre_eventos_${new Date().toISOString().split('T')[0]}`);
    };

    return (
        <div className="space-y-6">
            {pageMessage && (
                <div className={`rounded-2xl border p-4 text-sm ${pageMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                    {pageMessage.text}
                </div>
            )}
            <DeleteModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="¿Eliminar Pre-evento?"
                message="Esta acción no se puede deshacer. Se eliminará el pre-evento y sus registros asociados."
                itemName={itemToDelete?.subject}
            />
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 gradient-text">Pre-eventos</h1>
                    <p className="text-slate-500">Prepara solicitudes de evento, destinatarios y validación previa</p>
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
                    <button
                        onClick={() => navigate('/campaigns/new')}
                        className="btn-3d btn-3d-primary"
                    >
                        <Plus size={20} />
                        Nuevo Pre-evento
                    </button>
                </div>
            </div>

            {/* Search */}
            <div className="card-3d p-5 bg-white">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-500" size={20} />
                    <input
                        type="text"
                        placeholder="Buscar pre-eventos por asunto..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full box-border pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-0 focus:border-blue-500 focus:bg-white outline-none transition-all font-medium text-slate-700 hover:border-slate-200"
                    />
                </div>
            </div>

            {/* List */}
            <div className="space-y-4">
                {loading ? (
                    <div className="p-12 text-center text-slate-500">Cargando pre-eventos...</div>
                ) : campaigns.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 bg-slate-50 m-4 rounded-xl border border-dashed border-slate-300">
                        No hay pre-eventos creados aún.
                    </div>
                ) : (
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="p-4 font-semibold text-slate-600 text-sm">Asunto</th>
                                <th className="p-4 font-semibold text-slate-600 text-sm">Estado</th>
                                <th className="p-4 font-semibold text-slate-600 text-sm">Fecha Creación</th>
                                <th className="p-4 font-semibold text-slate-600 text-sm text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {campaigns.map((campaign) => (
                                <motion.tr
                                    key={campaign.id}
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="border-b border-slate-100 last:border-0 hover:bg-blue-50/50 transition-all cursor-pointer group"
                                    onClick={() => navigate(`/campaigns/${campaign.id}`)}
                                >
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
                                                <Mail size={20} />
                                            </div>
                                            <span className="font-medium text-slate-800">{campaign.subject}</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        {getStatusBadge(campaign.status)}
                                    </td>
                                    <td className="p-4 text-sm text-slate-600">
                                        {format(new Date(campaign.createdAt), 'dd MMM yyyy HH:mm', { locale: es })}
                                    </td>
                                    <td className="p-4 text-right">
                                        <div className="flex justify-end gap-2">
                                            <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">
                                                Ver Detalles
                                            </button>
                                            <button
                                                onClick={(e) => handleDeleteClick(e, campaign)}
                                                className="text-red-600 hover:text-red-800 text-sm font-medium"
                                            >
                                                Eliminar
                                            </button>
                                        </div>
                                    </td>
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
        </div>
    );
}
