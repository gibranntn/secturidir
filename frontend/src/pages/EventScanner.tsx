import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Camera, CameraOff, CheckCircle2, QrCode, RefreshCw, ScanLine, ShieldCheck, UserRound, XCircle } from 'lucide-react';
import { BASE_URL, request } from '../api/client';

interface InvitationLookup {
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
}

declare global {
    interface Window {
        BarcodeDetector?: {
            new(options?: { formats?: string[] }): {
                detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
            };
            getSupportedFormats?: () => Promise<string[]>;
        };
    }
}

export default function EventScanner() {
    const { id } = useParams();
    const navigate = useNavigate();
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const detectorRef = useRef<{ detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>> } | null>(null);
    const scanLockRef = useRef(false);

    const [cameraEnabled, setCameraEnabled] = useState(false);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [manualValue, setManualValue] = useState('');
    const [lookupLoading, setLookupLoading] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [lookupResult, setLookupResult] = useState<InvitationLookup | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [messageType, setMessageType] = useState<'success' | 'error' | null>(null);

    const supportsDetector = typeof window !== 'undefined' && typeof window.BarcodeDetector !== 'undefined';

    const eventId = useMemo(() => Number(id), [id]);

    const extractToken = (raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed) return '';
        const match = trimmed.match(/\/invitation\/([^/?#]+)/i);
        return match?.[1] || trimmed;
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        setCameraEnabled(false);
    };

    useEffect(() => {
        return () => stopCamera();
    }, []);

    useEffect(() => {
        let intervalId: number | null = null;

        const startCamera = async () => {
            if (!supportsDetector || !videoRef.current) return;

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: 'environment' },
                    audio: false
                });
                streamRef.current = stream;
                videoRef.current.srcObject = stream;
                await videoRef.current.play();

                detectorRef.current = new window.BarcodeDetector!({ formats: ['qr_code'] });
                setCameraEnabled(true);
                setCameraError(null);

                intervalId = window.setInterval(async () => {
                    if (!videoRef.current || !detectorRef.current || scanLockRef.current) return;
                    try {
                        const barcodes = await detectorRef.current.detect(videoRef.current);
                        const token = extractToken(barcodes[0]?.rawValue || '');
                        if (token) {
                            scanLockRef.current = true;
                            setManualValue(token);
                            await handleLookup(token);
                            scanLockRef.current = false;
                        }
                    } catch (_error) {
                        // ignore frame read errors
                    }
                }, 900);
            } catch (error) {
                setCameraError(error instanceof Error ? error.message : 'No se pudo abrir la cámara.');
                stopCamera();
            }
        };

        startCamera();

        return () => {
            if (intervalId) window.clearInterval(intervalId);
        };
    }, [supportsDetector]);

    const handleLookup = async (tokenValue?: string) => {
        const token = extractToken(tokenValue ?? manualValue);
        if (!token) return;

        setLookupLoading(true);
        setMessage(null);
        setLookupResult(null);

        try {
            const data = await request<InvitationLookup>(`/events/invitation/${token}`);
            if (data.event.id !== eventId) {
                throw new Error('Este QR pertenece a otro evento.');
            }
            setLookupResult(data);
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'No se pudo leer el QR.');
            setMessageType('error');
        } finally {
            setLookupLoading(false);
        }
    };

    const handleConfirmAccess = async () => {
        if (!lookupResult) return;
        setConfirming(true);
        setMessage(null);
        try {
            const data = await request<InvitationLookup>(`/events/scan/${lookupResult.guest.qrToken}`, {
                method: 'POST',
                body: JSON.stringify({ eventId })
            });
            setLookupResult(data);
            setMessage('Asistencia registrada correctamente.');
            setMessageType('success');
        } catch (error) {
            setMessage(error instanceof Error ? error.message : 'No se pudo registrar el acceso.');
            setMessageType('error');
        } finally {
            setConfirming(false);
        }
    };

    const fullName = lookupResult ? `${lookupResult.guest.nombres} ${lookupResult.guest.primerApellido}`.trim() : '';

    return (
        <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate(`/events/${id}`)} className="p-2 hover:bg-slate-100 rounded-full transition-all">
                        <ArrowLeft size={20} className="text-slate-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Escaneo QR</h1>
                        <p className="text-slate-500">Verifica identidad, confirma visualmente y registra asistencia.</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {cameraEnabled ? (
                        <button onClick={stopCamera} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 flex items-center gap-2">
                            <CameraOff size={16} />
                            Apagar cámara
                        </button>
                    ) : null}
                    <button onClick={() => navigate(0)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 flex items-center gap-2">
                        <RefreshCw size={16} />
                        Reiniciar
                    </button>
                </div>
            </div>

            <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-6">
                <section className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                        <ScanLine size={18} className="text-blue-600" />
                        <h2 className="font-semibold text-slate-700">Lectura del QR</h2>
                    </div>
                    <div className="p-5 space-y-4">
                        {supportsDetector ? (
                            <div className="overflow-hidden rounded-3xl bg-slate-950 aspect-[4/3] relative">
                                <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
                                <div className="absolute inset-x-10 top-1/2 -translate-y-1/2 border-2 border-emerald-300 rounded-3xl h-36 shadow-[0_0_0_9999px_rgba(15,23,42,0.28)]" />
                            </div>
                        ) : (
                            <div className="rounded-3xl border border-dashed border-slate-300 p-8 text-center text-slate-500 bg-slate-50">
                                <Camera className="mx-auto mb-3 text-slate-400" size={32} />
                                Tu navegador no soporta lectura directa de QR. Usa el modo manual pegando el token o la liga.
                            </div>
                        )}

                        {cameraError && (
                            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                                {cameraError}
                            </div>
                        )}

                        <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                            <label className="block text-sm font-semibold text-slate-700">Modo manual</label>
                            <textarea
                                value={manualValue}
                                onChange={(e) => setManualValue(e.target.value)}
                                rows={3}
                                placeholder="Pega aquí el token QR o la liga completa de la invitación..."
                                className="w-full rounded-2xl border border-slate-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                            />
                            <button
                                onClick={() => handleLookup()}
                                disabled={lookupLoading}
                                className="w-full rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <QrCode size={18} />
                                {lookupLoading ? 'Buscando...' : 'Consultar QR'}
                            </button>
                        </div>
                    </div>
                </section>

                <section className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                        <ShieldCheck size={18} className="text-emerald-600" />
                        <h2 className="font-semibold text-slate-700">Validación visual</h2>
                    </div>
                    <div className="p-5 space-y-4">
                        {message && (
                            <div className={`rounded-2xl border p-4 text-sm ${messageType === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                                {message}
                            </div>
                        )}

                        {!lookupResult ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-slate-500">
                                <UserRound className="mx-auto mb-3 text-slate-400" size={30} />
                                Cuando leas un QR aquí verás la foto, el nombre y los datos del invitado.
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center gap-4">
                                    <div className="h-24 w-24 rounded-3xl overflow-hidden bg-blue-100 text-blue-700 flex items-center justify-center text-3xl font-black">
                                        {lookupResult.guest.photoUrl ? (
                                            <img src={`${BASE_URL}${lookupResult.guest.photoUrl}`} alt={fullName} className="h-full w-full object-cover" />
                                        ) : (
                                            fullName.charAt(0).toUpperCase()
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-2xl font-black text-slate-800">{fullName}</h3>
                                        <p className="text-sm text-slate-500 mt-1">{lookupResult.guest.email || 'Sin correo'}</p>
                                        <div className="mt-2 flex flex-wrap gap-2">
                                            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">{lookupResult.guest.status}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid sm:grid-cols-2 gap-4 text-sm text-slate-600">
                                    <div className="rounded-2xl border border-slate-200 p-4">
                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Cargo</p>
                                        <p className="mt-2">{lookupResult.guest.cargo || 'Sin cargo registrado'}</p>
                                    </div>
                                    <div className="rounded-2xl border border-slate-200 p-4">
                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Institución</p>
                                        <p className="mt-2">{lookupResult.guest.institucion || 'Sin institución registrada'}</p>
                                    </div>
                                </div>

                                <div className="rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900">
                                    Verifica visualmente a la persona antes de aceptar el acceso. El sistema registrará fecha y hora de entrada.
                                </div>

                                <div className="grid sm:grid-cols-2 gap-3">
                                    <button
                                        onClick={() => {
                                            setLookupResult(null);
                                            setManualValue('');
                                            setMessage(null);
                                        }}
                                        className="rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold py-3 px-4 flex items-center justify-center gap-2"
                                    >
                                        <XCircle size={18} />
                                        Limpiar lectura
                                    </button>
                                    <button
                                        onClick={handleConfirmAccess}
                                        disabled={confirming}
                                        className="rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 disabled:opacity-50 flex items-center justify-center gap-2"
                                    >
                                        <CheckCircle2 size={18} />
                                        {confirming ? 'Registrando...' : 'Dar acceso'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {!supportsDetector && (
                            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-start gap-3">
                                <AlertTriangle size={18} className="mt-0.5" />
                                <p>Para lectura directa con cámara se recomienda Chrome en Android o un navegador compatible con `BarcodeDetector`.</p>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
