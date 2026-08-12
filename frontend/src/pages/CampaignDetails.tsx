import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { request, BASE_URL, ApiError } from '../api/client';
import { ArrowLeft, FileText, Users, Send, CheckCircle, Clock, Paperclip, Download, AlertTriangle } from 'lucide-react';

interface Recipient {
    contactId: number;
    name: string;
    email: string;
    source_list: string;
    organization?: string;
    cargo?: string | null;
    duplicateCount: number;
}

interface RecipientAppearance {
    contactId: number;
    name: string;
    email: string;
    source_list: string;
    organization?: string | null;
    cargo?: string | null;
    hierarchy: number;
}

interface RecipientException {
    email: string;
    duplicateCount: number;
    selectedContactId: number;
    selectedCargo?: string | null;
    appearances: RecipientAppearance[];
}

interface RecipientSummary {
    totalRawRecipients: number;
    totalUniqueRecipients: number;
    duplicateGroups: number;
}

interface RecipientPayload {
    recipients: Recipient[];
    exceptions: RecipientException[];
    summary: RecipientSummary;
}

interface Campaign {
    id: number;
    subject: string;
    body: string;
    status: string;
    attachmentUrl?: string;
    createdAt: string;
}

export default function CampaignDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [campaign, setCampaign] = useState<Campaign | null>(null);
    const [recipientData, setRecipientData] = useState<RecipientPayload | null>(null);
    const [recipientOverrides, setRecipientOverrides] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [pageMessage, setPageMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const getActionErrorMessage = (error: unknown, fallback: string) => {
        if (error instanceof ApiError && error.status === 403) {
            return error.message;
        }
        if (error instanceof Error && error.message) {
            return error.message;
        }
        return fallback;
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [camp, recs] = await Promise.all([
                    request<Campaign>(`/campaigns/${id}`),
                    request<RecipientPayload>(`/campaigns/${id}/recipients`)
                ]);
                setCampaign(camp);
                setRecipientData(recs);
                setRecipientOverrides(
                    Object.fromEntries(
                        recs.exceptions.map((exception) => [exception.email, exception.selectedContactId])
                    )
                );
            } catch (error) {
                console.error('Error fetching details:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id]);

    const buildOverridePayload = () => Object.entries(recipientOverrides).map(([email, contactId]) => ({
        email,
        contactId
    }));

    const handleSend = async () => {
        if (!confirm('¿Estás seguro de enviar este pre-evento?')) return;
        setProcessing(true);
        setPageMessage(null);
        try {
            await request(`/campaigns/${id}/status`, {
                method: 'POST',
                body: JSON.stringify({ status: 'SENT', recipientOverrides: buildOverridePayload() })
            });
            setCampaign((prev) => prev ? { ...prev, status: 'SENT' } : null);
            setPageMessage({ type: 'success', text: 'Pre-evento enviado correctamente.' });
        } catch (error) {
            console.error('Error sending campaign:', error);
            setPageMessage({ type: 'error', text: getActionErrorMessage(error, 'No se pudo enviar el pre-evento.') });
        } finally {
            setProcessing(false);
        }
    };

    const handleApprove = async () => {
        if (!confirm('¿Estás seguro de aprobar este pre-evento? Si tiene fecha de evento, se creará automáticamente.')) return;
        setProcessing(true);
        setPageMessage(null);
        try {
            await request(`/campaigns/${id}/approve`, {
                method: 'POST',
                body: JSON.stringify({ recipientOverrides: buildOverridePayload() })
            });
            setCampaign((prev) => prev ? { ...prev, status: 'APPROVED' } : null);
            setPageMessage({ type: 'success', text: 'Pre-evento aprobado correctamente.' });
        } catch (error) {
            console.error('Error approving campaign:', error);
            setPageMessage({ type: 'error', text: getActionErrorMessage(error, 'No se pudo aprobar el pre-evento.') });
        } finally {
            setProcessing(false);
        }
    };

    const handleStatusChange = async (newStatus: string) => {
        if (!confirm(`¿Estás seguro de cambiar el estado a ${newStatus}?`)) return;
        setPageMessage(null);
        try {
            await request(`/campaigns/${id}/status`, {
                method: 'POST',
                body: JSON.stringify({ status: newStatus })
            });
            setCampaign(prev => prev ? { ...prev, status: newStatus } : null);
            setPageMessage({ type: 'success', text: `Estado actualizado a ${newStatus}.` });
        } catch (error) {
            console.error('Error updating status:', error);
            setPageMessage({ type: 'error', text: getActionErrorMessage(error, 'No se pudo actualizar el estado.') });
        }
    };

    const handleOverrideChange = (email: string, contactId: number) => {
        setRecipientOverrides((prev) => ({
            ...prev,
            [email]: contactId
        }));
    };

    const resolvedDuplicateRecipients = (recipientData?.exceptions || []).map((exception) => {
        const selectedContactId = recipientOverrides[exception.email] ?? exception.selectedContactId;
        const selectedAppearance = exception.appearances.find((appearance) => appearance.contactId === selectedContactId) || exception.appearances[0];
        return {
            contactId: selectedAppearance.contactId,
            email: exception.email,
            name: selectedAppearance.name,
            source_list: selectedAppearance.source_list,
            organization: selectedAppearance.organization,
            cargo: selectedAppearance.cargo,
            duplicateCount: exception.duplicateCount
        };
    });

    const displayedRecipients = [
        ...(recipientData?.recipients || []),
        ...resolvedDuplicateRecipients
    ];

    if (loading) return <div className="p-8 text-center text-slate-500">Cargando detalles...</div>;
    if (!campaign) return <div className="p-8 text-center text-red-500">Pre-evento no encontrado</div>;

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'DRAFT': return 'bg-slate-100 text-slate-700';
            case 'PENDING_APPROVAL': return 'bg-orange-100 text-orange-700';
            case 'APPROVED': return 'bg-green-100 text-green-700';
            case 'SENT': return 'bg-blue-100 text-blue-700';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6">
            {pageMessage && (
                <div className={`rounded-2xl border p-4 text-sm ${pageMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                    {pageMessage.text}
                </div>
            )}
            <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/campaigns')} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                        <ArrowLeft size={20} className="text-slate-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">{campaign.subject}</h1>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(campaign.status)}`}>
                                {campaign.status}
                            </span>
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                                <Clock size={12} />
                                {new Date(campaign.createdAt).toLocaleDateString()}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex gap-2 flex-wrap">
                    {campaign.status === 'DRAFT' && (
                        <button
                            onClick={() => handleStatusChange('PENDING_APPROVAL')}
                            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2 text-sm font-medium"
                        >
                            <CheckCircle size={16} />
                            Solicitar Aprobación
                        </button>
                    )}
                    {campaign.status === 'PENDING_APPROVAL' && (
                        <button
                            onClick={handleApprove}
                            disabled={processing}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-50"
                        >
                            <CheckCircle size={16} />
                            {processing ? 'Aprobando...' : 'Aprobar con Selección'}
                        </button>
                    )}
                    {campaign.status === 'APPROVED' && (
                        <button
                            onClick={handleSend}
                            disabled={processing}
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm font-medium shadow-lg shadow-blue-200 disabled:opacity-50"
                        >
                            <Send size={16} />
                            {processing ? 'Enviando...' : 'Enviar Ahora'}
                        </button>
                    )}
                </div>
            </div>

            {recipientData && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-400">Destinatarios origen</p>
                        <p className="text-2xl font-bold text-slate-800 mt-1">{recipientData.summary.totalRawRecipients}</p>
                        <p className="text-xs text-slate-500 mt-1">Incluye duplicados, triplicados o más por correo</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-400">Correos únicos</p>
                        <p className="text-2xl font-bold text-slate-800 mt-1">{recipientData.summary.totalUniqueRecipients}</p>
                        <p className="text-xs text-slate-500 mt-1">Total real que se enviará después de resolver duplicados</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                        <p className="text-xs uppercase tracking-wide text-slate-400">Correos repetidos</p>
                        <p className="text-2xl font-bold text-slate-800 mt-1">{recipientData.summary.duplicateGroups}</p>
                        <p className="text-xs text-slate-500 mt-1">Cada grupo requiere elegir el registro/cargo correcto</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
                <div className="xl:col-span-3 space-y-6">
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                            <FileText size={18} className="text-slate-400" />
                            <h2 className="font-semibold text-slate-700">Contenido del Mensaje</h2>
                        </div>
                        <div className="p-6 prose prose-slate max-w-none">
                            <div className="whitespace-pre-wrap text-slate-600 leading-relaxed">
                                {campaign.body}
                            </div>
                        </div>
                        {campaign.attachmentUrl && (
                            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50">
                                <a
                                    href={`${BASE_URL}${campaign.attachmentUrl}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg hover:border-blue-300 transition-colors group"
                                >
                                    <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                                        <Paperclip size={20} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-medium text-slate-700">Archivo Adjunto</p>
                                        <p className="text-xs text-slate-400">Clic para descargar</p>
                                    </div>
                                    <Download size={16} className="text-slate-400 group-hover:text-blue-600" />
                                </a>
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 bg-amber-50 flex items-center gap-2">
                            <AlertTriangle size={18} className="text-amber-500" />
                            <h2 className="font-semibold text-slate-700">Resolución de Correos Duplicados</h2>
                        </div>
                        {recipientData && recipientData.exceptions.length > 0 ? (
                            <div className="p-6 space-y-6">
                                <p className="text-sm text-slate-600">
                                    El sistema encontró correos repetidos. Antes de aprobar o enviar, elige con qué registro y cargo debe salir cada correo.
                                </p>
                                {recipientData.exceptions.map((exception) => {
                                    const selectedContactId = recipientOverrides[exception.email] ?? exception.selectedContactId;
                                    return (
                                        <div key={exception.email} className="border border-slate-200 rounded-xl p-4 space-y-3">
                                            <div className="flex items-center justify-between gap-3 flex-wrap">
                                                <div>
                                                    <p className="font-semibold text-slate-800">{exception.email}</p>
                                                    <p className="text-xs text-slate-500">
                                                        {exception.duplicateCount} apariciones detectadas para este correo.
                                                    </p>
                                                </div>
                                                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 text-xs font-semibold">
                                                    Selección requerida
                                                </span>
                                            </div>
                                            <div className="space-y-2">
                                                {exception.appearances.map((appearance) => {
                                                    const checked = selectedContactId === appearance.contactId;
                                                    return (
                                                        <label
                                                            key={`${exception.email}-${appearance.contactId}-${appearance.source_list}`}
                                                            className={`block border rounded-lg p-3 cursor-pointer transition-colors ${checked ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-blue-300'}`}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name={`duplicate-${exception.email}`}
                                                                checked={checked}
                                                                onChange={() => handleOverrideChange(exception.email, appearance.contactId)}
                                                                className="sr-only"
                                                            />
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div>
                                                                    <p className="text-sm font-semibold text-slate-800">{appearance.name}</p>
                                                                    <p className="text-xs text-slate-500 mt-1">Cargo: {appearance.cargo || 'Sin cargo capturado'}</p>
                                                                    <p className="text-xs text-slate-500">Lista fuente: {appearance.source_list}</p>
                                                                    <p className="text-xs text-slate-500">Jerarquía: {appearance.hierarchy}</p>
                                                                    {appearance.organization && (
                                                                        <p className="text-xs text-slate-500">Institución: {appearance.organization}</p>
                                                                    )}
                                                                </div>
                                                                {checked && <span className="text-xs font-bold text-blue-600">Seleccionado</span>}
                                                            </div>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="p-6 text-sm text-slate-600">
                                No se encontraron correos duplicados en este pre-evento.
                            </div>
                        )}
                    </div>
                </div>

                <div className="xl:col-span-2 space-y-6">
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Users size={18} className="text-slate-400" />
                                <h2 className="font-semibold text-slate-700">Destinatarios Finales</h2>
                            </div>
                            <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-xs font-bold">
                                {displayedRecipients.length}
                            </span>
                        </div>

                        <div className="max-h-[700px] overflow-y-auto divide-y divide-slate-100">
                            {displayedRecipients.length === 0 ? (
                                <div className="p-8 text-center text-slate-400 text-sm">No hay destinatarios seleccionados.</div>
                            ) : (
                                displayedRecipients.map((recipient) => (
                                    <div key={`${recipient.email}-${recipient.contactId}`} className="p-4 hover:bg-slate-50 transition-colors">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-sm font-medium text-slate-800">{recipient.name}</p>
                                                <p className="text-xs text-slate-500">{recipient.email}</p>
                                                <p className="text-xs text-slate-500 mt-1">Cargo: {recipient.cargo || 'Sin cargo capturado'}</p>
                                                <div className="flex items-center gap-2 mt-2 flex-wrap">
                                                    <span className="text-[10px] uppercase tracking-wider text-slate-400 bg-slate-100 px-1.5 rounded">
                                                        {recipient.source_list}
                                                    </span>
                                                    {recipient.duplicateCount > 1 && (
                                                        <span className="text-[10px] uppercase tracking-wider text-amber-700 bg-amber-100 px-1.5 rounded">
                                                            {recipient.duplicateCount} apariciones
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
                            <p className="text-xs text-slate-400">
                                * El envío masivo usa un solo correo por email único.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
