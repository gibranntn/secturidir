import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Save, Clock, User, Phone, Building, Tag, MapPin, Briefcase, AlertTriangle, Upload } from 'lucide-react';
import { request, BASE_URL } from '../api/client';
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
    extensionOficina?: string;
    rubro?: string;
    titulo?: string;
    cumpleanos?: string;
    asistente?: string;
    asistenteTitulo?: string;
    asistenteCargo?: string;
    emailAsistente?: string;
    telefonoAsistente?: string;
    secretarioTitulo?: string;
    secretarioNombre?: string;
    secretarioCargo?: string;
    secretarioEmail?: string;
    secretarioTelefono?: string;
    municipio?: string;
    estado?: string;
    periodo?: string;
    fechaInicioPeriodo?: string;
    fechaFinPeriodo?: string;
    photoUrl?: string;
    contactEmails?: Array<{ email: string; label?: string; isPrimary?: boolean }>;
    contactPhones?: Array<{ number: string; type?: string; isPrimary?: boolean }>;
}

interface ListMemberData {
    cargo?: string;
    institucion?: string;
    municipio?: string;
    estado?: string;
    periodo?: string;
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
    listId?: number;
    listMemberData?: ListMemberData;
    onSave: (lastComment: string, updatedData: Partial<Contact>, updatedListData: ListMemberData) => Promise<void>;
    title?: string;
    saveLabel?: string;
    showListSection?: boolean;
    photoFile?: File | null;
    onPhotoChange?: (file: File | null) => void;
    allowPhotoEdit?: boolean;
}

const formatDateInput = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
};

export default function ContactEditModal({
    isOpen,
    onClose,
    contact,
    listMemberData,
    onSave,
    title = 'Editar Contacto',
    saveLabel = 'Guardar Cambios',
    showListSection = true,
    photoFile = null,
    onPhotoChange,
    allowPhotoEdit = false
}: ContactEditModalProps) {
    const [formData, setFormData] = useState<Partial<Contact>>({ ...contact });
    const [memberData, setMemberData] = useState<ListMemberData>(listMemberData || {});
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [showHistory, setShowHistory] = useState(false);
    const [contactEmails, setContactEmails] = useState<EditableContactEmail[]>(buildInitialEmails(contact));
    const [contactPhones, setContactPhones] = useState<EditableContactPhone[]>(buildInitialPhones(contact));
    const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');

    useEffect(() => {
        if (isOpen) {
            setFormData({ ...contact });
            setMemberData(listMemberData || {});
            setComment('');
            setContactEmails(buildInitialEmails(contact));
            setContactPhones(buildInitialPhones(contact));
            fetchHistory();
        }
    }, [isOpen, contact, listMemberData]);

    useEffect(() => {
        if (photoFile) {
            const objectUrl = URL.createObjectURL(photoFile);
            setPhotoPreviewUrl(objectUrl);
            return () => URL.revokeObjectURL(objectUrl);
        }

        if (contact.photoUrl) {
            setPhotoPreviewUrl(`${BASE_URL}${contact.photoUrl}`);
            return;
        }

        setPhotoPreviewUrl('');
    }, [photoFile, contact.photoUrl]);

    const fetchHistory = async () => {
        try {
            const data = await request<HistoryEntry[]>(`/lists/members/${contact.id}/history`);
            setHistory(data);
        } catch (error) {
            console.error('Error fetching history:', error);
            setHistory([]);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await onSave(
                comment,
                {
                    ...formData,
                    email: contactEmails.find((item) => item.isPrimary)?.email || '',
                    celular: contactPhones.find((item) => item.type === 'CELULAR')?.number || contactPhones.find((item) => item.isPrimary)?.number || '',
                    contactEmails,
                    contactPhones
                },
                showListSection ? memberData : {}
            );
            onClose();
        } catch (_error) {
            alert('Error al guardar los cambios');
        } finally {
            setLoading(false);
        }
    };

    const fieldLabels: Record<string, string> = {
        titulo: 'Titulo',
        nombres: 'Nombres',
        primerApellido: 'Primer apellido',
        segundoApellido: 'Segundo apellido',
        cargo: 'Cargo global',
        institucion: 'Institucion general',
        email: 'Correo principal',
        celular: 'Celular',
        telefonoOficina: 'Telefono oficina',
        extensionOficina: 'Extension oficina',
        rubro: 'Rubro',
        cumpleanos: 'Cumpleanos',
        asistente: 'Asistente',
        asistenteTitulo: 'Titulo asistente',
        asistenteCargo: 'Cargo asistente',
        emailAsistente: 'Correo asistente',
        telefonoAsistente: 'Telefono asistente',
        secretarioTitulo: 'Titulo secretario',
        secretarioNombre: 'Secretario',
        secretarioCargo: 'Cargo secretario',
        secretarioEmail: 'Correo secretario',
        secretarioTelefono: 'Telefono secretario',
        municipio: 'Municipio',
        estado: 'Estado',
        periodo: 'Periodo',
        fechaInicioPeriodo: 'Inicio del periodo',
        fechaFinPeriodo: 'Fin del periodo'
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
                        initial={{ scale: 0.94, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.94, opacity: 0, y: 20 }}
                        className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl relative z-10 overflow-hidden flex flex-col max-h-[94vh]"
                    >
                        <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-blue-50/30 flex justify-between items-center">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800">{title}</h2>
                                <p className="text-sm text-slate-500">{showListSection ? 'Separa cambios generales del titular y cambios propios de esta lista.' : 'Edita la ficha general completa del titular.'}</p>
                            </div>
                            {contact.id ? (
                                <button
                                    onClick={() => setShowHistory(!showHistory)}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${showHistory ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                                >
                                    <Clock size={16} />
                                    {showHistory ? 'Ocultar Historial' : 'Ver Historial'}
                                </button>
                            ) : null}
                        </div>

                        <div className="flex flex-1 overflow-hidden">
                            <form onSubmit={handleSave} className="flex-1 min-h-0 flex flex-col">
                                <div className="flex-1 overflow-y-auto p-7 lg:p-8 space-y-8">
                                    <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
                                        <div className="flex items-start gap-3">
                                            <AlertTriangle size={18} className="text-amber-600 mt-0.5" />
                                            <div className="text-sm text-amber-900">
                                                <p className="font-bold">Datos del titular</p>
                                                <p>Los cambios de este bloque impactan todas las listas donde exista este contacto.</p>
                                            </div>
                                        </div>
                                    </section>

                                    <section className="rounded-2xl border border-slate-200 p-6 bg-slate-50/40">
                                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className="h-20 w-20 overflow-hidden rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-2xl font-bold">
                                                    {photoPreviewUrl ? (
                                                        <img src={photoPreviewUrl} alt={contact.nombres || 'Contacto'} className="h-full w-full object-cover" />
                                                    ) : (
                                                        (formData.nombres || contact.nombres || '?').charAt(0).toUpperCase()
                                                    )}
                                                </div>
                                                <div className="space-y-1">
                                                    <p className="text-sm font-bold text-slate-800">Foto unica del titular</p>
                                                    <p className="text-sm text-slate-600">Esta foto pertenece al contacto general y se vera igual en todas sus listas.</p>
                                                    {!allowPhotoEdit ? (
                                                        <p className="text-xs font-medium text-blue-700">La foto se administra desde editar contacto o nuevo contacto.</p>
                                                    ) : null}
                                                    {photoFile ? (
                                                        <p className="text-xs text-slate-500">Archivo seleccionado: {photoFile.name}</p>
                                                    ) : null}
                                                </div>
                                            </div>

                                            {allowPhotoEdit && onPhotoChange ? (
                                                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-50">
                                                    <Upload size={16} />
                                                    {photoPreviewUrl ? 'Cambiar Foto' : 'Subir Foto'}
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={(e) => onPhotoChange(e.target.files?.[0] || null)}
                                                        className="hidden"
                                                    />
                                                </label>
                                            ) : null}
                                        </div>
                                    </section>

                                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                        <section className="rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <User size={13} /> Datos Personales
                                            </h3>
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Titulo</label>
                                                    <input type="text" value={formData.titulo || ''} onChange={(e) => setFormData({ ...formData, titulo: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div className="md:col-span-2">
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Nombres</label>
                                                    <input type="text" value={formData.nombres || ''} onChange={(e) => setFormData({ ...formData, nombres: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Primer Apellido</label>
                                                    <input type="text" value={formData.primerApellido || ''} onChange={(e) => setFormData({ ...formData, primerApellido: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Segundo Apellido</label>
                                                    <input type="text" value={formData.segundoApellido || ''} onChange={(e) => setFormData({ ...formData, segundoApellido: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Cargo Global</label>
                                                    <input type="text" value={formData.cargo || ''} onChange={(e) => setFormData({ ...formData, cargo: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Rubro</label>
                                                    <input type="text" value={formData.rubro || ''} onChange={(e) => setFormData({ ...formData, rubro: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                        </section>

                                        <section className="rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <Briefcase size={13} /> Contacto General
                                            </h3>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Institucion General</label>
                                                <input type="text" value={formData.institucion || ''} onChange={(e) => setFormData({ ...formData, institucion: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Telefono Oficina</label>
                                                    <input type="text" value={formData.telefonoOficina || ''} onChange={(e) => setFormData({ ...formData, telefonoOficina: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Extension</label>
                                                    <input type="text" value={formData.extensionOficina || ''} onChange={(e) => setFormData({ ...formData, extensionOficina: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                            <ContactChannelsEditor
                                                emails={contactEmails}
                                                phones={contactPhones}
                                                onEmailsChange={setContactEmails}
                                                onPhonesChange={setContactPhones}
                                            />
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Cumpleanos</label>
                                                    <input type="date" value={formatDateInput(formData.cumpleanos)} onChange={(e) => setFormData({ ...formData, cumpleanos: e.target.value || undefined })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Municipio General</label>
                                                    <input type="text" value={formData.municipio || ''} onChange={(e) => setFormData({ ...formData, municipio: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Estado General</label>
                                                    <input type="text" value={formData.estado || ''} onChange={(e) => setFormData({ ...formData, estado: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Inicio del Periodo</label>
                                                    <input type="date" value={formatDateInput(formData.fechaInicioPeriodo)} onChange={(e) => setFormData({ ...formData, fechaInicioPeriodo: e.target.value || undefined })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Fin del Periodo</label>
                                                    <input type="date" value={formatDateInput(formData.fechaFinPeriodo)} onChange={(e) => setFormData({ ...formData, fechaFinPeriodo: e.target.value || undefined })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                        </section>

                                        <section className="rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <Building size={13} /> Secretaria(o)
                                            </h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Titulo Secretario</label>
                                                    <input type="text" value={formData.secretarioTitulo || ''} onChange={(e) => setFormData({ ...formData, secretarioTitulo: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Nombre Secretario</label>
                                                    <input type="text" value={formData.secretarioNombre || ''} onChange={(e) => setFormData({ ...formData, secretarioNombre: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Cargo Secretario</label>
                                                    <input type="text" value={formData.secretarioCargo || ''} onChange={(e) => setFormData({ ...formData, secretarioCargo: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Telefono Secretario</label>
                                                    <input type="text" value={formData.secretarioTelefono || ''} onChange={(e) => setFormData({ ...formData, secretarioTelefono: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Correo Secretario</label>
                                                <input type="email" value={formData.secretarioEmail || ''} onChange={(e) => setFormData({ ...formData, secretarioEmail: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                            </div>
                                        </section>

                                        <section className="rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <Phone size={13} /> Asistente
                                            </h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Nombre Asistente</label>
                                                    <input type="text" value={formData.asistente || ''} onChange={(e) => setFormData({ ...formData, asistente: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Titulo Asistente</label>
                                                    <input type="text" value={formData.asistenteTitulo || ''} onChange={(e) => setFormData({ ...formData, asistenteTitulo: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Cargo Asistente</label>
                                                    <input type="text" value={formData.asistenteCargo || ''} onChange={(e) => setFormData({ ...formData, asistenteCargo: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Telefono Asistente</label>
                                                    <input type="text" value={formData.telefonoAsistente || ''} onChange={(e) => setFormData({ ...formData, telefonoAsistente: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Correo Asistente</label>
                                                <input type="email" value={formData.emailAsistente || ''} onChange={(e) => setFormData({ ...formData, emailAsistente: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                            </div>
                                        </section>
                                    </div>

                                    {showListSection ? (
                                    <section className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5">
                                        <div className="flex items-start gap-3">
                                            <Tag size={18} className="text-blue-600 mt-0.5" />
                                            <div className="text-sm text-blue-900">
                                                <p className="font-bold">Datos de la participacion en esta lista</p>
                                                <p>Los cambios de este bloque solo impactan la lista actual.</p>
                                            </div>
                                        </div>
                                    </section>
                                    ) : null}

                                    {showListSection ? (
                                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                        <section className="rounded-2xl border border-slate-200 p-6 space-y-5 bg-slate-50/40">
                                            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                                <Tag size={13} /> Ficha de Lista
                                            </h3>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Cargo en esta Lista</label>
                                                    <input type="text" value={memberData.cargo || ''} onChange={(e) => setMemberData({ ...memberData, cargo: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Institucion en esta Lista</label>
                                                    <input type="text" value={memberData.institucion || ''} onChange={(e) => setMemberData({ ...memberData, institucion: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Municipio en esta Lista</label>
                                                    <input type="text" value={memberData.municipio || ''} onChange={(e) => setMemberData({ ...memberData, municipio: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-bold text-slate-500 mb-1.5">Estado en esta Lista</label>
                                                    <input type="text" value={memberData.estado || ''} onChange={(e) => setMemberData({ ...memberData, estado: e.target.value })} className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Periodo en esta Lista</label>
                                                <input type="text" value={memberData.periodo || ''} onChange={(e) => setMemberData({ ...memberData, periodo: e.target.value })} placeholder="Ej. 2022 - 2027" className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white" />
                                            </div>
                                        </section>

                                        <section className="rounded-2xl border border-emerald-200 p-6 space-y-4 bg-emerald-50/40">
                                            <h3 className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-2">
                                                <MapPin size={13} /> Nota de Verificacion
                                            </h3>
                                            <div>
                                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Comentario sobre la actualizacion</label>
                                                <textarea
                                                    rows={8}
                                                    value={comment}
                                                    onChange={(e) => setComment(e.target.value)}
                                                    placeholder="Ej: Se confirmo cargo y se actualizo la institucion solo para esta lista."
                                                    className="w-full px-3 py-2.5 border border-emerald-200 bg-white rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none text-sm resize-none"
                                                />
                                            </div>
                                        </section>
                                    </div>
                                    ) : null}
                                </div>

                                <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-white/95">
                                    <button type="button" onClick={onClose} className="px-6 py-2.5 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-semibold">
                                        Cancelar
                                    </button>
                                    <button type="submit" disabled={loading} className="bg-blue-600 text-white px-8 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition-all flex items-center gap-2 disabled:opacity-50">
                                        <Save size={18} />
                                        {loading ? 'Guardando...' : saveLabel}
                                    </button>
                                </div>
                            </form>

                            <AnimatePresence>
                                {showHistory && contact.id ? (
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
                                                                <div className="truncate italic">{entry.oldValue || '(Vacio)'}</div>
                                                            </div>
                                                            <div className="text-slate-600">
                                                                <div className="font-bold text-blue-600">Nuevo:</div>
                                                                <div className="truncate font-medium">{entry.newValue || '(Vacio)'}</div>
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
                                ) : null}
                            </AnimatePresence>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
