import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Code2, Eye, FileText, Save, Send, Trash2, Upload, X } from 'lucide-react';
import { request, BASE_URL } from '../api/client';
interface BirthdayContact {
    id: number;
    nombre: string;
    email: string;
    institucion?: string;
    cumpleanos: string;
    photoUrl?: string;
}
interface BirthdayHistoryEntry {
    id: string;
    createdAt: string;
    createdBy?: {
        userId?: number;
        email?: string;
    };
    subject: string;
    messageMode: 'standard' | 'customHtml';
    standardMessage?: string;
    customHtml?: string;
    imageUrl?: string;
    sent: number;
    failed: number;
    recipients: Array<{
        contact: string;
        email: string;
        status: 'sent' | 'failed';
        error?: string;
    }>;
}
interface BirthdayTemplate {
    id: string;
    name: string;
    subject: string;
    messageMode: 'standard' | 'customHtml';
    standardMessage: string;
    customHtml: string;
}
const DEFAULT_SUBJECT = '🎂 ¡Feliz Cumpleaños!';
const DEFAULT_MESSAGE = `En este día tan especial, queremos enviarte nuestros mejores deseos.
Que este nuevo año de vida esté lleno de éxitos, alegría y momentos inolvidables.`;
const DEFAULT_HTML = `<!DOCTYPE html>
<html>
  <body style="font-family: Arial, sans-serif; background: #f8fafc; padding: 24px;">
    <div style="max-width: 640px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; border: 1px solid #e2e8f0;">
      <h1 style="color: #db2777; margin-top: 0;">¡Feliz cumpleaños, {{nombre}}!</h1>
      <p style="color: #475569; line-height: 1.7;">Te deseamos un día lleno de alegría, salud y mucho éxito.</p>
      <p style="color: #475569; line-height: 1.7;">Recibe un abrazo de parte del equipo de Turismo.</p>
      <img src="{{imagen_url}}" alt="Imagen de felicitación" style="max-width: 100%; border-radius: 12px; margin: 20px 0;" />
      <p style="color: #475569; line-height: 1.7;">Institución: {{institucion}}</p>
      <p style="color: #475569; line-height: 1.7;">Con aprecio,<br /><strong>Equipo de Turismo</strong></p>
    </div>
  </body>
</html>`;
const TEMPLATE_STORAGE_KEY = 'birthday_email_templates_v1';
export default function BirthdayComposer() {
    const navigate = useNavigate();
    const [birthdays, setBirthdays] = useState<BirthdayContact[]>([]);
    const [loading, setLoading] = useState(false);
    const [image, setImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [sending, setSending] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
    const [subject, setSubject] = useState(DEFAULT_SUBJECT);
    const [messageMode, setMessageMode] = useState<'standard' | 'customHtml'>('standard');
    const [standardMessage, setStandardMessage] = useState(DEFAULT_MESSAGE);
    const [customHtml, setCustomHtml] = useState(DEFAULT_HTML);
    const [history, setHistory] = useState<BirthdayHistoryEntry[]>([]);
    const [templates, setTemplates] = useState<BirthdayTemplate[]>([]);
    const [templateName, setTemplateName] = useState('');
    useEffect(() => {
        fetchBirthdays();
        fetchHistory();
        loadTemplates();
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
    const fetchHistory = async () => {
        try {
            const data = await request<BirthdayHistoryEntry[]>('/birthdays/history');
            setHistory(data || []);
        } catch (error) {
            console.error('Error fetching birthday history:', error);
        }
    };
    const loadTemplates = () => {
        try {
            const raw = localStorage.getItem(TEMPLATE_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            setTemplates(Array.isArray(parsed) ? parsed : []);
        } catch (error) {
            setTemplates([]);
        }
    };
    const persistTemplates = (nextTemplates: BirthdayTemplate[]) => {
        setTemplates(nextTemplates);
        localStorage.setItem(TEMPLATE_STORAGE_KEY, JSON.stringify(nextTemplates));
    };
    const saveCurrentTemplate = () => {
        if (!templateName.trim()) {
            setMessage({ type: 'error', text: 'Ponle nombre a la plantilla antes de guardarla.' });
            return;
        }
        const nextTemplates = [
            {
                id: `tpl-${Date.now()}`,
                name: templateName.trim(),
                subject,
                messageMode,
                standardMessage,
                customHtml
            },
            ...templates
        ];
        persistTemplates(nextTemplates);
        setTemplateName('');
        setMessage({ type: 'success', text: 'Plantilla guardada correctamente.' });
    };
    const loadTemplate = (template: BirthdayTemplate) => {
        setSubject(template.subject);
        setMessageMode(template.messageMode);
        setStandardMessage(template.standardMessage);
        setCustomHtml(template.customHtml);
        setMessage({ type: 'success', text: `Plantilla "${template.name}" cargada.` });
    };
    const deleteTemplate = (templateId: string) => {
        const nextTemplates = templates.filter((template) => template.id !== templateId);
        persistTemplates(nextTemplates);
    };
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setImage(file);
        const reader = new FileReader();
        reader.onloadend = () => setImagePreview(reader.result as string);
        reader.readAsDataURL(file);
    };
    const handleSend = async () => {
        if (birthdays.length === 0) {
            setMessage({ type: 'error', text: 'No hay personas con cumpleaños hoy' });
            return;
        }
        if (!subject.trim()) {
            setMessage({ type: 'error', text: 'Debes capturar un asunto para el correo.' });
            return;
        }
        if (messageMode === 'standard' && !standardMessage.trim()) {
            setMessage({ type: 'error', text: 'Debes capturar el cuerpo del mensaje estándar.' });
            return;
        }
        if (messageMode === 'customHtml' && !customHtml.trim()) {
            setMessage({ type: 'error', text: 'Debes capturar el HTML personalizado.' });
            return;
        }
        setSending(true);
        setMessage(null);
        try {
            const formData = new FormData();
            formData.append('subject', subject);
            formData.append('messageMode', messageMode);
            formData.append('message', standardMessage);
            formData.append('customHtml', customHtml);
            if (image) formData.append('image', image);
            const response = await fetch(`${BASE_URL}/api/birthdays/send`, {
                method: 'POST',
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
                body: formData
            });
            const result = await response.json();
            if (!response.ok) {
                setMessage({ type: 'error', text: result.error || 'Error al enviar correos' });
                return;
            }
            setMessage({ type: 'success', text: `¡Enviados ${result.sent} correos exitosamente!` });
            fetchHistory();
        } catch (error) {
            console.error('Error sending birthday emails:', error);
            setMessage({ type: 'error', text: 'Error al enviar correos de cumpleaños' });
        } finally {
            setSending(false);
        }
    };
    const previewHtml = useMemo(() => {
        const sample = birthdays[0];
        const sampleName = sample?.nombre || 'Nombre de ejemplo';
        const sampleEmail = sample?.email || 'correo@ejemplo.com';
        const sampleInstitution = sample?.institucion || 'Institución de ejemplo';
        const sampleFirstName = sampleName.split(' ')[0] || sampleName;
        const sampleImage = imagePreview || 'https://via.placeholder.com/600x240?text=Imagen+de+felicitacion';
        if (messageMode === 'standard') {
            const body = standardMessage.trim() || DEFAULT_MESSAGE;
            return `<!DOCTYPE html>
<html>
  <body style="font-family: Arial, sans-serif; background: #f8fafc; padding: 24px;">
    <div style="max-width: 640px; margin: 0 auto; background: white; border-radius: 16px; padding: 32px; border: 1px solid #e2e8f0;">
      <h1 style="color: #db2777; margin-top: 0;">¡Feliz cumpleaños, ${sampleName}!</h1>
      <p style="color: #475569; line-height: 1.7;">${body.replace(/\n/g, '<br />')}</p>
      ${imagePreview ? `<img src="${sampleImage}" alt="Imagen de felicitación" style="max-width: 100%; border-radius: 12px; margin: 20px 0;" />` : ''}
      <p style="color: #475569; line-height: 1.7;">Con aprecio,<br /><strong>Equipo de Turismo</strong></p>
    </div>
  </body>
</html>`;
        }
        return customHtml
            .split('{{nombre}}').join(sampleName)
            .split('{{primer_nombre}}').join(sampleFirstName)
            .split('{{email}}').join(sampleEmail)
            .split('{{institucion}}').join(sampleInstitution)
            .split('{{imagen_url}}').join(sampleImage);
    }, [birthdays, customHtml, imagePreview, messageMode, standardMessage]);
    return (
        <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate('/')} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Compositor de Cumpleaños</h1>
                    <p className="text-sm text-slate-500">Redacta, previsualiza, guarda plantillas y revisa el historial de envíos.</p>
                </div>
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <section className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Asunto del correo</label>
                        <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-end">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Guardar plantilla</label>
                            <input type="text" value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="Ej. Cumpleaños institucional formal" className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none" />
                        </div>
                        <button onClick={saveCurrentTemplate} type="button" className="px-4 py-3 rounded-xl bg-slate-900 text-white font-semibold flex items-center justify-center gap-2">
                            <Save size={16} /> Guardar plantilla
                        </button>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Tipo de contenido</label>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <button type="button" onClick={() => setMessageMode('standard')} className={`p-4 rounded-xl border text-left transition-colors ${messageMode === 'standard' ? 'border-pink-400 bg-pink-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                                <div className="flex items-center gap-2 font-semibold text-slate-800"><FileText size={18} className="text-pink-600" />Correo estándar</div>
                                <p className="text-xs text-slate-500 mt-1">Escribes el mensaje y el sistema arma el diseño.</p>
                            </button>
                            <button type="button" onClick={() => setMessageMode('customHtml')} className={`p-4 rounded-xl border text-left transition-colors ${messageMode === 'customHtml' ? 'border-purple-400 bg-purple-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                                <div className="flex items-center gap-2 font-semibold text-slate-800"><Code2 size={18} className="text-purple-600" />HTML personalizado</div>
                                <p className="text-xs text-slate-500 mt-1">Pegas tu HTML completo con variables.</p>
                            </button>
                        </div>
                    </div>
                    {messageMode === 'standard' ? (
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Mensaje del correo</label>
                            <textarea value={standardMessage} onChange={(e) => setStandardMessage(e.target.value)} rows={10} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-pink-500 outline-none" />
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <label className="block text-sm font-semibold text-slate-700">HTML personalizado</label>
                            <textarea value={customHtml} onChange={(e) => setCustomHtml(e.target.value)} rows={18} className="w-full px-4 py-3 border border-slate-300 rounded-xl font-mono text-sm focus:ring-2 focus:ring-purple-500 outline-none" />
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-1">
                                <p className="font-semibold text-slate-700">Variables disponibles:</p>
                                <p><code>{'{{nombre}}'}</code>, <code>{'{{primer_nombre}}'}</code>, <code>{'{{email}}'}</code>, <code>{'{{institucion}}'}</code>, <code>{'{{imagen_url}}'}</code></p>
                            </div>
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Imagen de Felicitación (Opcional)</label>
                        <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 hover:border-pink-300 transition-colors">
                            {imagePreview ? (
                                <div className="relative">
                                    <img src={imagePreview} alt="Preview" className="w-full rounded-lg max-h-80 object-contain bg-slate-50" />
                                    <button onClick={() => { setImage(null); setImagePreview(null); }} className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition-colors shadow-lg">
                                        <X size={16} />
                                    </button>
                                </div>
                            ) : (
                                <label className="cursor-pointer flex flex-col items-center py-8">
                                    <Upload className="text-slate-400 mb-2" size={32} />
                                    <span className="text-sm text-slate-600 font-medium">Click para subir imagen</span>
                                    <span className="text-xs text-slate-400 mt-1">PNG, JPG, GIF (máx 5MB)</span>
                                    <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                                </label>
                            )}
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <button onClick={() => navigate('/')} className="px-4 py-3 text-slate-600 hover:bg-slate-50 rounded-xl transition-colors font-semibold border border-slate-200">Cancelar</button>
                        <button onClick={handleSend} disabled={sending || loading} className="px-6 py-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-xl font-semibold shadow-lg shadow-pink-500/30 hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
                            <Send size={16} /> {sending ? 'Enviando...' : 'Enviar Correos'}
                        </button>
                    </div>
                </section>
                <aside className="xl:col-span-5 space-y-6">
                    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                        <h2 className="font-bold text-slate-800 flex items-center gap-2 mb-3"><Eye size={18} className="text-blue-600" />Vista previa</h2>
                        <iframe title="Birthday email preview" srcDoc={previewHtml} className="w-full h-[420px] rounded-xl border border-slate-200 bg-white" />
                    </section>
                    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                        <h2 className="font-bold text-slate-800 flex items-center gap-2"><Calendar size={18} className="text-pink-600" />Cumpleaños de Hoy</h2>
                        <p className="text-sm text-slate-500 mt-1">{loading ? 'Cargando...' : `${birthdays.length} persona${birthdays.length === 1 ? '' : 's'} detectadas`}</p>
                        <div className="mt-4 space-y-3 max-h-64 overflow-y-auto">
                            {birthdays.length === 0 ? (
                                <div className="text-sm text-slate-500 bg-slate-50 rounded-xl p-4">No hay cumpleaños hoy.</div>
                            ) : birthdays.map((contact) => (
                                <div key={contact.id} className="rounded-xl border border-pink-100 bg-pink-50/40 p-4">
                                    <div className="flex items-center gap-3">
                                        <div className="h-12 w-12 overflow-hidden rounded-full bg-pink-200 flex items-center justify-center text-sm font-bold text-pink-700">
                                            {contact.photoUrl ? (
                                                <img src={`${BASE_URL}${contact.photoUrl}`} alt={contact.nombre} className="h-full w-full object-cover" />
                                            ) : (
                                                contact.nombre.charAt(0).toUpperCase()
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-semibold text-slate-800">{contact.nombre}</p>
                                            <p className="text-xs text-slate-500 mt-1">{contact.institucion || contact.email}</p>
                                            <p className="text-xs text-slate-400 mt-1">{contact.email}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                        <h2 className="font-bold text-slate-800 flex items-center gap-2 mb-3"><Save size={18} className="text-slate-700" />Plantillas guardadas</h2>
                        <div className="space-y-3 max-h-64 overflow-y-auto">
                            {templates.length === 0 ? (
                                <div className="text-sm text-slate-500 bg-slate-50 rounded-xl p-4">Aún no has guardado plantillas.</div>
                            ) : templates.map((template) => (
                                <div key={template.id} className="rounded-xl border border-slate-200 p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-semibold text-slate-800">{template.name}</p>
                                            <p className="text-xs text-slate-500 mt-1">{template.messageMode === 'standard' ? 'Correo estándar' : 'HTML personalizado'}</p>
                                        </div>
                                        <button onClick={() => deleteTemplate(template.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                    <div className="flex gap-2 mt-3">
                                        <button onClick={() => loadTemplate(template)} className="px-3 py-2 text-sm font-semibold bg-slate-900 text-white rounded-lg">Cargar</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                        <h2 className="font-bold text-slate-800 flex items-center gap-2 mb-3"><Calendar size={18} className="text-emerald-600" />Historial de envíos</h2>
                        <div className="space-y-3 max-h-80 overflow-y-auto">
                            {history.length === 0 ? (
                                <div className="text-sm text-slate-500 bg-slate-50 rounded-xl p-4">Aún no hay envíos registrados.</div>
                            ) : history.map((entry) => (
                                <div key={entry.id} className="rounded-xl border border-slate-200 p-4">
                                    <p className="font-semibold text-slate-800">{entry.subject}</p>
                                    <p className="text-xs text-slate-500 mt-1">{new Date(entry.createdAt).toLocaleString()}</p>
                                    <p className="text-xs text-slate-500 mt-1">Enviados: {entry.sent} · Fallidos: {entry.failed}</p>
                                    <p className="text-xs text-slate-400 mt-1">Modo: {entry.messageMode === 'standard' ? 'Correo estándar' : 'HTML personalizado'}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                    {message && (
                        <section className={`rounded-2xl border p-4 ${message.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                            <p className="text-sm font-medium">{message.text}</p>
                        </section>
                    )}
                </aside>
            </div>
        </div>
    );
}
