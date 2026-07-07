import { Mail, Phone, Plus, Trash2 } from 'lucide-react';

export type EditableContactEmail = {
    email: string;
    label?: string;
    isPrimary: boolean;
};

export type EditableContactPhone = {
    number: string;
    type: string;
    isPrimary: boolean;
};

type ContactChannelsEditorProps = {
    emails: EditableContactEmail[];
    phones: EditableContactPhone[];
    onEmailsChange: (emails: EditableContactEmail[]) => void;
    onPhonesChange: (phones: EditableContactPhone[]) => void;
};

const PHONE_TYPES = [
    { value: 'CELULAR', label: 'Celular' },
    { value: 'OFICINA', label: 'Oficina' },
    { value: 'WHATSAPP', label: 'WhatsApp' },
    { value: 'CASA', label: 'Casa' },
    { value: 'OTRO', label: 'Otro' }
];

const emptyEmail = (isPrimary = false): EditableContactEmail => ({
    email: '',
    label: '',
    isPrimary
});

const emptyPhone = (isPrimary = false): EditableContactPhone => ({
    number: '',
    type: 'CELULAR',
    isPrimary
});

export const buildInitialEmails = (contact?: {
    email?: string | null;
    contactEmails?: Array<{ email: string; label?: string | null; isPrimary?: boolean | null }>;
}) => {
    const fromRelations = (contact?.contactEmails || []).map((item) => ({
        email: item.email || '',
        label: item.label || '',
        isPrimary: Boolean(item.isPrimary)
    })).filter((item) => item.email.trim());

    const normalized = fromRelations.length > 0 ? fromRelations : (contact?.email ? [emptyEmail(true)] : []);

    if (fromRelations.length === 0 && contact?.email) {
        normalized[0].email = contact.email;
        normalized[0].label = normalized[0].label || 'Principal';
    }

    if (normalized.length === 0) {
        return [emptyEmail(true)];
    }

    const hasPrimary = normalized.some((item) => item.isPrimary);
    return normalized.map((item, index) => ({
        ...item,
        isPrimary: hasPrimary ? item.isPrimary : index === 0
    }));
};

export const buildInitialPhones = (contact?: {
    celular?: string | null;
    telefonoOficina?: string | null;
    contactPhones?: Array<{ number: string; type?: string | null; isPrimary?: boolean | null }>;
}) => {
    const fromRelations = (contact?.contactPhones || []).map((item) => ({
        number: item.number || '',
        type: item.type || 'OTRO',
        isPrimary: Boolean(item.isPrimary)
    })).filter((item) => item.number.trim());

    if (fromRelations.length > 0) {
        const hasPrimary = fromRelations.some((item) => item.isPrimary);
        return fromRelations.map((item, index) => ({
            ...item,
            isPrimary: hasPrimary ? item.isPrimary : index === 0
        }));
    }

    const phones: EditableContactPhone[] = [];
    if (contact?.celular) {
        phones.push({ number: contact.celular, type: 'CELULAR', isPrimary: true });
    }
    if (contact?.telefonoOficina) {
        phones.push({ number: contact.telefonoOficina, type: 'OFICINA', isPrimary: phones.length === 0 });
    }

    return phones.length > 0 ? phones : [emptyPhone(true)];
};

export default function ContactChannelsEditor({ emails, phones, onEmailsChange, onPhonesChange }: ContactChannelsEditorProps) {
    const updateEmail = (index: number, patch: Partial<EditableContactEmail>) => {
        onEmailsChange(emails.map((item, itemIndex) => {
            if (itemIndex !== index) {
                return patch.isPrimary ? { ...item, isPrimary: false } : item;
            }

            return { ...item, ...patch };
        }));
    };

    const addEmail = () => onEmailsChange([...emails, emptyEmail(false)]);

    const removeEmail = (index: number) => {
        const next = emails.filter((_, itemIndex) => itemIndex !== index);
        if (next.length === 0) {
            onEmailsChange([emptyEmail(true)]);
            return;
        }

        if (!next.some((item) => item.isPrimary)) {
            next[0].isPrimary = true;
        }

        onEmailsChange(next);
    };

    const updatePhone = (index: number, patch: Partial<EditableContactPhone>) => {
        onPhonesChange(phones.map((item, itemIndex) => {
            if (itemIndex !== index) {
                return patch.isPrimary ? { ...item, isPrimary: false } : item;
            }

            return { ...item, ...patch };
        }));
    };

    const addPhone = () => onPhonesChange([...phones, emptyPhone(false)]);

    const removePhone = (index: number) => {
        const next = phones.filter((_, itemIndex) => itemIndex !== index);
        if (next.length === 0) {
            onPhonesChange([emptyPhone(true)]);
            return;
        }

        if (!next.some((item) => item.isPrimary)) {
            next[0].isPrimary = true;
        }

        onPhonesChange(next);
    };

    return (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-slate-200 p-6 bg-slate-50/40 space-y-5">
                <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <Mail size={13} /> Correos
                    </h3>
                    <button type="button" onClick={addEmail} className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                        <Plus size={14} /> Agregar correo
                    </button>
                </div>
                <div className="space-y-4">
                    {emails.map((item, index) => (
                        <div key={`email-${index}`} className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4">
                            <div className="min-w-0">
                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Correo</label>
                                <input
                                    type="email"
                                    value={item.email}
                                    onChange={(e) => updateEmail(index, { email: e.target.value })}
                                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                />
                            </div>
                            <div className="min-w-0">
                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Etiqueta</label>
                                <input
                                    type="text"
                                    value={item.label || ''}
                                    onChange={(e) => updateEmail(index, { label: e.target.value })}
                                    placeholder="Principal / Trabajo"
                                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                />
                            </div>
                            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                <input
                                    type="radio"
                                    checked={item.isPrimary}
                                    onChange={() => updateEmail(index, { isPrimary: true })}
                                />
                                Principal
                            </label>
                            <button type="button" onClick={() => removeEmail(index)} className="text-slate-400 hover:text-red-600 self-start">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            </section>

            <section className="rounded-2xl border border-slate-200 p-6 bg-slate-50/40 space-y-5">
                <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                        <Phone size={13} /> Teléfonos y Celulares
                    </h3>
                    <button type="button" onClick={addPhone} className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                        <Plus size={14} /> Agregar número
                    </button>
                </div>
                <div className="space-y-4">
                    {phones.map((item, index) => (
                        <div key={`phone-${index}`} className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4">
                            <div className="min-w-0">
                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Número</label>
                                <input
                                    type="text"
                                    value={item.number}
                                    onChange={(e) => updatePhone(index, { number: e.target.value })}
                                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                                />
                            </div>
                            <div className="min-w-0">
                                <label className="block text-xs font-bold text-slate-500 mb-1.5">Tipo</label>
                                <select
                                    value={item.type}
                                    onChange={(e) => updatePhone(index, { type: e.target.value })}
                                    className="w-full px-3 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm bg-white"
                                >
                                    {PHONE_TYPES.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>
                            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                <input
                                    type="radio"
                                    checked={item.isPrimary}
                                    onChange={() => updatePhone(index, { isPrimary: true })}
                                />
                                Principal
                            </label>
                            <button type="button" onClick={() => removePhone(index)} className="text-slate-400 hover:text-red-600 self-start">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}
