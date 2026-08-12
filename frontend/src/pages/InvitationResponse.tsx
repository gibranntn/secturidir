import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock3, Mail, MapPin, XCircle } from 'lucide-react';
import { BASE_URL, publicRequest } from '../api/client';

interface InvitationPayload {
    event: {
        id: number;
        name: string;
        date: string;
    };
    guest: {
        id: number;
        status: string;
        qrToken: string;
        nombres: string;
        primerApellido: string;
        email?: string;
        photoUrl?: string;
        cargo?: string;
        institucion?: string;
    };
    invitationUrl: string;
    qrImageUrl?: string | null;
}

export default function InvitationResponse() {
    const { token } = useParams();
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [payload, setPayload] = useState<InvitationPayload | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);

    const loadInvitation = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const data = await publicRequest<InvitationPayload>(`/events/invitation/${token}`);
            setPayload(data);
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'No se pudo cargar la invitación.');
            setMessageType('error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadInvitation();
    }, [token]);

    const handleResponse = async (response: 'CONFIRMED' | 'DECLINED') => {
        if (!token) return;
        setProcessing(true);
        setMessage(null);
        try {
            const data = await publicRequest<{ guestName: string; status: string }>(`/events/invitation/${token}/respond`, {
                method: 'POST',
                body: JSON.stringify({ response })
            });
            setPayload((prev) => prev ? {
                ...prev,
                guest: {
                    ...prev.guest,
                    status: data.status
                }
            } : prev);
            setMessage(response === 'CONFIRMED'
                ? 'Tu asistencia quedó confirmada correctamente.'
                : 'Registramos que no podrás asistir. Gracias por avisarnos.');
            setMessageType('success');
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'No se pudo registrar tu respuesta.');
            setMessageType('error');
        } finally {
            setProcessing(false);
        }
    };

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center text-slate-500">Cargando invitación...</div>;
    }

    if (!payload) {
        return (
            <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
                <div className="max-w-lg w-full rounded-3xl bg-white border border-red-100 shadow-xl p-8 text-center space-y-4">
                    <XCircle className="mx-auto text-red-500" size={42} />
                    <h1 className="text-2xl font-bold text-slate-800">Invitación no disponible</h1>
                    <p className="text-slate-500">{message || 'No encontramos una invitación válida para este enlace.'}</p>
                </div>
            </div>
        );
    }

    const fullName = `${payload.guest.nombres} ${payload.guest.primerApellido}`.trim();

    return (
        <div className="min-h-screen bg-[radial-gradient(circle_at_top,#dbeafe,transparent_45%),linear-gradient(180deg,#f8fafc_0%,#e2e8f0_100%)] p-6 md:p-10">
            <div className="max-w-3xl mx-auto space-y-6">
                <div className="rounded-[28px] bg-white/95 border border-white shadow-2xl overflow-hidden">
                    <div className="bg-slate-900 text-white p-8">
                        <p className="text-sm uppercase tracking-[0.3em] text-blue-200">Invitación al evento</p>
                        <h1 className="text-3xl md:text-4xl font-black mt-3">{payload.event.name}</h1>
                        <div className="mt-4 flex flex-wrap gap-4 text-sm text-slate-200">
                            <span className="inline-flex items-center gap-2"><Calendar size={16} /> {new Date(payload.event.date).toLocaleString()}</span>
                            <span className="inline-flex items-center gap-2"><Mail size={16} /> {payload.guest.email || 'Sin correo'}</span>
                        </div>
                    </div>

                    <div className="p-8 grid md:grid-cols-[120px_1fr] gap-6 items-start">
                        <div className="h-28 w-28 rounded-3xl overflow-hidden bg-blue-100 flex items-center justify-center text-3xl font-black text-blue-700">
                            {payload.guest.photoUrl ? (
                                <img src={`${BASE_URL}${payload.guest.photoUrl}`} alt={fullName} className="h-full w-full object-cover" />
                            ) : (
                                fullName.charAt(0).toUpperCase()
                            )}
                        </div>

                        <div className="space-y-3">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-[0.25em] text-slate-400">Invitado</p>
                                <h2 className="text-2xl font-bold text-slate-800 mt-1">{fullName}</h2>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4 text-sm text-slate-600">
                                <div className="rounded-2xl border border-slate-200 p-4">
                                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Cargo</p>
                                    <p className="mt-2">{payload.guest.cargo || 'Sin cargo registrado'}</p>
                                </div>
                                <div className="rounded-2xl border border-slate-200 p-4">
                                    <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Institución</p>
                                    <p className="mt-2">{payload.guest.institucion || 'Sin institución registrada'}</p>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
                                <p className="font-bold">Tu estado actual</p>
                                <p className="mt-1">
                                    {payload.guest.status === 'CONFIRMED' && 'Ya confirmaste tu asistencia.'}
                                    {payload.guest.status === 'DECLINED' && 'Nos indicaste que no podrás asistir.'}
                                    {payload.guest.status === 'ATTENDED' && 'Tu asistencia ya fue registrada el día del evento.'}
                                    {payload.guest.status === 'PENDING' && 'Aún no registramos tu respuesta.'}
                                    {payload.guest.status === 'CALLBACK' && 'Tu invitación está en seguimiento.'}
                                    {payload.guest.status === 'NO_RESPONSE' && 'Tu invitación sigue sin respuesta confirmada.'}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {message && (
                    <div className={`rounded-2xl border p-4 text-sm ${messageType === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                        {message}
                    </div>
                )}

                <div className="rounded-[28px] bg-white/95 border border-white shadow-xl p-8 space-y-5">
                    <div className="flex items-center gap-3">
                        <Clock3 className="text-slate-400" size={20} />
                        <div>
                            <h3 className="text-lg font-bold text-slate-800">Confirma tu respuesta</h3>
                            <p className="text-sm text-slate-500">Tu QR personal se validará el día del evento al ingresar.</p>
                        </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                        <button
                            disabled={processing || payload.guest.status === 'ATTENDED'}
                            onClick={() => handleResponse('CONFIRMED')}
                            className="rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 px-5 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            <CheckCircle2 size={18} />
                            Confirmo asistencia
                        </button>
                        <button
                            disabled={processing || payload.guest.status === 'ATTENDED'}
                            onClick={() => handleResponse('DECLINED')}
                            className="rounded-2xl bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold py-4 px-5 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            <XCircle size={18} />
                            No podré asistir
                        </button>
                    </div>

                    {payload.qrImageUrl && (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                            <p className="text-sm font-semibold text-slate-700">Tu QR personal</p>
                            <p className="text-xs text-slate-500 mt-1">Puedes presentarlo directamente desde esta página el día del evento.</p>
                            <div className="mt-4 flex flex-col items-center gap-3">
                                <img
                                    src={payload.qrImageUrl}
                                    alt="QR personal del invitado"
                                    className="w-56 max-w-full rounded-2xl border border-slate-200 bg-white p-3"
                                />
                                <a
                                    href={payload.invitationUrl}
                                    className="text-xs text-blue-600 hover:text-blue-700 break-all text-center"
                                >
                                    {payload.invitationUrl}
                                </a>
                            </div>
                        </div>
                    )}

                    <div className="rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
                        <p className="font-semibold text-slate-700">Importante</p>
                        <p className="mt-1">Aunque confirmes aquí, el acceso final se valida con tu QR personal y revisión visual el día del evento.</p>
                        <p className="mt-2 inline-flex items-center gap-2 text-slate-400"><MapPin size={14} /> Conserva este enlace o el correo original.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
