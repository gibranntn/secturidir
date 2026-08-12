import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { request } from '../api/client';
import { ArrowLeft, Plus, Search, Trash2, GripVertical, CheckCircle, FileText, FileSpreadsheet, Edit2, Upload, Download, X } from 'lucide-react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';
import { motion, AnimatePresence } from 'framer-motion';
import ContactEditModal from '../components/ContactEditModal';
import ImportTemplateGuide from '../components/ImportTemplateGuide';
import ImportColumnMapper from '../components/ImportColumnMapper';
import { getRemainingMissingColumns, hasAnyColumnMapping, prevalidateImportFile } from '../utils/importTemplateValidation';
import type { ImportColumnMapping } from '../utils/importTemplateValidation';

interface ListMember {
    contactId: number;
    listId: number;
    customHierarchy?: number;
    cargo?: string;
    institucion?: string;
    municipio?: string;
    estado?: string;
    periodo?: string;
    lastVerified?: string;
    lastComment?: string;
    contact: {
        id: number;
        nombres: string;
        primerApellido: string;
        segundoApellido?: string;
        cargo: string;
        institucion: string;
        email: string;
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
        contactEmails?: Array<{ email: string; label?: string; isPrimary?: boolean }>;
        contactPhones?: Array<{ number: string; type?: string; isPrimary?: boolean }>;
    };
}

interface List {
    id: number;
    name: string;
    category?: string;
    color?: string;
    lastUpdated?: string;
    nextUpdateDue?: string;
    members: ListMember[];
}

interface ListHealthRulesSettings {
    greenUntilDays: number;
    yellowUntilDays: number;
    cycleDays: number;
}

interface ConsultationMembership {
    listId: number;
    listName: string;
    listCategory?: string;
    cargo?: string | null;
    lastVerified?: string | null;
    inCurrentList: boolean;
}

interface ConsultationResult {
    id: number;
    nombres: string;
    primerApellido: string;
    segundoApellido?: string;
    email?: string;
    institucion?: string;
    cargo?: string | null;
    inCurrentList: boolean;
    memberships: ConsultationMembership[];
}

export default function ListDetails() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [list, setList] = useState<List | null>(null);
    const [loading, setLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);
    const [verifyingMember, setVerifyingMember] = useState<ListMember | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showConsultModal, setShowConsultModal] = useState(false);
    const [consultingLists, setConsultingLists] = useState(false);
    const [consultationResults, setConsultationResults] = useState<ConsultationResult[]>([]);
    const [consultationError, setConsultationError] = useState<string | null>(null);

    // Edit List State
    const [showEditListModal, setShowEditListModal] = useState(false);
    const [editListName, setEditListName] = useState('');
    const [editListCategory, setEditListCategory] = useState('');

    // Import State
    const [showImportModal, setShowImportModal] = useState(false);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [importing, setImporting] = useState(false);
    const [importResult, setImportResult] = useState<any>(null);
    const [importPrecheck, setImportPrecheck] = useState<any>(null);
    const [importColumnMapping, setImportColumnMapping] = useState<ImportColumnMapping>({});
    const [precheckingImport, setPrecheckingImport] = useState(false);
    const [healthRules, setHealthRules] = useState<ListHealthRulesSettings>({ greenUntilDays: 45, yellowUntilDays: 75, cycleDays: 90 });
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const parsePermissions = (): string[] => {
        if (user.role === 'ADMIN') return [];
        if (!user.permissions) return [];
        try {
            return typeof user.permissions === 'string' ? JSON.parse(user.permissions) : user.permissions;
        } catch (error) {
            return [];
        }
    };

    const permissions = parsePermissions();
    const hasPermission = (perm: string) => user.role === 'ADMIN' || permissions.includes(perm);
    const canManageLists = hasPermission('MANAGE_LISTS');
    const canVerifyMembers = hasPermission('VERIFY_MEMBERS');


    const handleImportFileChange = async (file: File | null) => {
        setImportFile(file);
        setImportResult(null);
        setImportPrecheck(null);
        setImportColumnMapping({});

        if (!file) {
            return;
        }

        setPrecheckingImport(true);
        try {
            const result = await prevalidateImportFile(file);
            setImportPrecheck(result);
        } catch (error) {
            console.error('Import prevalidation error:', error);
            setImportPrecheck({
                canImport: false,
                missingColumns: [],
                detectedColumns: [],
                previewRows: [],
                warnings: ['No se pudo leer el archivo. Revisa que sea un .xlsx o .csv válido.']
            });
        } finally {
            setPrecheckingImport(false);
        }
    };


    const remainingMissingColumns = getRemainingMissingColumns(importPrecheck, importColumnMapping);
    const canImportCurrentFile = Boolean(importFile) && remainingMissingColumns.length === 0;

    const handleImport = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!importFile || !canImportCurrentFile) return;

        setImporting(true);
        const formData = new FormData();
        formData.append('file', importFile);
        if (id) formData.append('listId', id);

        if (hasAnyColumnMapping(importColumnMapping)) {
            formData.append('columnMapping', JSON.stringify(importColumnMapping));
        }

        try {
            const data = await request<any>('/import/contacts', {
                method: 'POST',
                body: formData,
            });
            setImportResult(data);
            setImportFile(null);
            fetchList(); // Refresh list to see new members
        } catch (error) {
            console.error('Import error:', error);
            const importError = error as Error & { details?: { missingColumns?: string[]; detectedColumns?: string[] } };
            setImportResult({
                error: importError.message || 'Error al importar el archivo.',
                details: importError.details
            });
        } finally {
            setImporting(false);
        }
    };

    const handleEditList = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await request(`/lists/${id}`, {
                method: 'PUT',
                body: JSON.stringify({
                    name: editListName,
                    category: editListCategory,
                })
            });
            setShowEditListModal(false);
            fetchList();
        } catch (error) {
            alert('Error al actualizar la lista');
        }
    };

    // Add Member State
    const [searchContact, setSearchContact] = useState('');
    const [foundContacts, setFoundContacts] = useState<any[]>([]);
    const [searchMember, setSearchMember] = useState('');

    const fetchList = async () => {
        setLoading(true);
        try {
            const data = await request<List>(`/lists/${id}`);
            // Ensure members are sorted by order
            if (data.members) {
                data.members.sort((a, b) => (a.customHierarchy ?? 99) - (b.customHierarchy ?? 99));
            } else {
                data.members = [];
            }
            setList(data);
        } catch (error) {
            console.error('Error fetching list:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchList();
    }, [id]);

    useEffect(() => {
        const fetchHealthRules = async () => {
            try {
                const data = await request<ListHealthRulesSettings>('/system-settings/list-health-rules');
                setHealthRules(data);
            } catch (error) {
                console.error('Error fetching health rules:', error);
            }
        };
        fetchHealthRules();
    }, []);

    const handleSearchContacts = async () => {
        if (searchContact.length < 3) return;
        try {
            const data = await request<any>(`/contacts?search=${searchContact}`);
            // Filter out contacts already in the list
            const existingIds = list?.members.map(m => m.contactId) || [];
            setFoundContacts(data.contacts.filter((c: any) => !existingIds.includes(c.id)));
        } catch (error) {
            console.error('Error searching contacts:', error);
        }
    };

    const handleAddMember = async (contactId: number) => {
        try {
            await request(`/lists/${id}/members`, {
                method: 'POST',
                body: JSON.stringify({ contactIds: [contactId] })
            });
            setShowAddModal(false);
            setSearchContact('');
            setFoundContacts([]);
            fetchList();
        } catch (error) {
            alert('Error al agregar miembro');
        }
    };

    const handleConsultLists = async () => {
        const term = searchMember.trim();
        if (term.length < 2) {
            setConsultationError('Escribe al menos 2 caracteres para consultar en listas.');
            setConsultationResults([]);
            setShowConsultModal(true);
            return;
        }

        setShowConsultModal(true);
        setConsultingLists(true);
        setConsultationError(null);

        try {
            const data = await request<{ results: ConsultationResult[] }>(`/contacts/consult/lists?search=${encodeURIComponent(term)}&currentListId=${id}`);
            setConsultationResults(data.results || []);
        } catch (error) {
            console.error('Error consulting lists:', error);
            setConsultationResults([]);
            setConsultationError(error instanceof Error ? error.message : 'No se pudo consultar en todas las listas.');
        } finally {
            setConsultingLists(false);
        }
    };

    const handleRemoveMember = async (contactId: number) => {
        if (!confirm('¿Estás seguro de eliminar este miembro de la lista?')) return;
        try {
            await request(`/lists/${id}/members/${contactId}`, {
                method: 'DELETE'
            });
            fetchList();
        } catch (error) {
            alert('Error al eliminar miembro');
        }
    };

    const handleVerifyMember = async (lastComment: string, contactData: any, listMemberData: any) => {
        if (!verifyingMember) return;
        try {
            await request(`/lists/${id}/members/${verifyingMember.contactId}/verify`, {
                method: 'POST',
                body: JSON.stringify({ lastComment, contactData, listMemberData })
            });
            setShowEditModal(false);
            setVerifyingMember(null);
            fetchList();
        } catch (error) {
            alert('Error al verificar contacto');
        }
    };

    const getHealthColor = (lastVerified?: string) => {
        if (!lastVerified) return 'bg-red-500';
        const days = Math.floor((new Date().getTime() - new Date(lastVerified).getTime()) / (1000 * 60 * 60 * 24));
        if (days < healthRules.greenUntilDays) return 'bg-emerald-500';
        if (days < healthRules.yellowUntilDays) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    const getHealthStats = () => {
        const members = list?.members || [];
        const green = members.filter(m => getHealthColor(m.lastVerified) === 'bg-emerald-500').length;
        const yellow = members.filter(m => getHealthColor(m.lastVerified) === 'bg-yellow-500').length;
        const red = members.filter(m => getHealthColor(m.lastVerified) === 'bg-red-500').length;
        return { green, yellow, red, total: members.length };
    };

    const filteredMembers = list?.members.filter(m => {
        const searchUpper = searchMember.toUpperCase();
        return m.contact.nombres.toUpperCase().includes(searchUpper) ||
            m.contact.primerApellido.toUpperCase().includes(searchUpper) ||
            (m.contact.segundoApellido || '').toUpperCase().includes(searchUpper) ||
            (m.contact.institucion || '').toUpperCase().includes(searchUpper) ||
            (m.cargo || m.contact.cargo || '').toUpperCase().includes(searchUpper) ||
            (m.contact.email || '').toUpperCase().includes(searchUpper);
    }) || [];

    const handleExportExcel = () => {
        if (!list) return;
        const data = filteredMembers.map(m => ({
            Nombre: `${m.contact.nombres} ${m.contact.primerApellido} ${m.contact.segundoApellido || ''}`.trim(),
            Cargo: m.cargo || m.contact.cargo || '-',
            Institución: m.contact.institucion || '-',
            Email: m.contact.email || '-',
            Celular: m.contact.celular || '-',
            'Última Verificación': m.lastVerified ? new Date(m.lastVerified).toLocaleDateString() : 'Nunca'
        }));
        exportToExcel(data, `Lista_${list.name}_${new Date().toISOString().split('T')[0]}`);
    };

    const handleExportPDF = () => {
        if (!list) return;
        const headers = ['Nombre', 'Cargo', 'Institución', 'Email', 'Última Verif.'];
        const data = filteredMembers.map(m => [
            `${m.contact.nombres} ${m.contact.primerApellido} ${m.contact.segundoApellido || ''}`.trim(),
            m.cargo || m.contact.cargo || '-',
            m.contact.institucion || '-',
            m.contact.email || '-',
            m.lastVerified ? new Date(m.lastVerified).toLocaleDateString() : 'Nunca'
        ]);
        exportToPDF(`Lista: ${list.name}`, headers, data, `Lista_${list.name}_${new Date().toISOString().split('T')[0]}`);
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Cargando detalles de la lista...</div>;
    if (!list) return <div className="p-8 text-center text-red-500">Lista no encontrada.</div>;

    const healthStats = getHealthStats();

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/lists')}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                >
                    <ArrowLeft size={20} />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-lg shadow-lg" style={{ backgroundColor: list.color || '#6366f1' }}>
                            {list.name[0]}
                        </div>
                        {list.name}
                        {canManageLists && (
                            <button
                                onClick={() => {
                                    setEditListName(list.name);
                                    setEditListCategory(list.category || '');
                                    setShowEditListModal(true);
                                }}
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors ml-2"
                                title="Editar Lista"
                            >
                                <Edit2 size={18} />
                            </button>
                        )}
                    </h1>
                    <p className="text-slate-500">{list.category}</p>
                </div>
                <div className="ml-auto flex gap-3 items-center">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                            type="text"
                            placeholder="Buscar miembro..."
                            value={searchMember}
                            onChange={(e) => setSearchMember(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleConsultLists();
                                }
                            }}
                            className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm w-64"
                        />
                    </div>
                    <button
                        onClick={handleConsultLists}
                        className="bg-white hover:bg-indigo-50 text-indigo-700 border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-2 transition-all shadow-sm font-bold text-sm"
                        title="Consultar si este contacto aparece en otras listas visibles para ti"
                    >
                        <Search size={16} />
                        Consultar en listas
                    </button>
                    <button
                        onClick={handleExportExcel}
                        title="Exportar a Excel"
                        className="bg-white hover:bg-emerald-50 text-emerald-600 border border-slate-200 p-2 rounded-xl transition-all shadow-sm"
                    >
                        <FileSpreadsheet size={20} />
                    </button>
                    <button
                        onClick={handleExportPDF}
                        title="Exportar a PDF"
                        className="bg-white hover:bg-red-50 text-red-600 border border-slate-200 p-2 rounded-xl transition-all shadow-sm"
                    >
                        <FileText size={20} />
                    </button>
                    {canManageLists && (
                        <>
                            <button
                                onClick={() => setShowImportModal(true)}
                                className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-2 transition-all shadow-sm hover-lift font-bold text-sm"
                            >
                                <Upload size={18} />
                                Importar a Lista
                            </button>
                            <button
                                onClick={() => setShowAddModal(true)}
                                className="btn-3d btn-3d-primary py-2 space-x-2"
                            >
                                <Plus size={18} />
                                <span>Agregar Miembro</span>
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Health Summary Bar */}
            <div className="flex items-center gap-4 bg-white rounded-2xl border border-slate-100 shadow-sm px-6 py-4">
                <span className="text-sm font-bold text-slate-600 mr-2">Salud de la Lista</span>
                <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span className="text-sm font-bold text-emerald-700">{healthStats.green}</span>
                    <span className="text-xs text-slate-400 ml-0.5">al día</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                    <span className="text-sm font-bold text-yellow-700">{healthStats.yellow}</span>
                    <span className="text-xs text-slate-400 ml-0.5">por vencer</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                    <span className="text-sm font-bold text-red-700">{healthStats.red}</span>
                    <span className="text-xs text-slate-400 ml-0.5">vencidos</span>
                </div>
                <div className="flex-1 mx-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                    {healthStats.total > 0 && (
                        <div className="h-full flex">
                            <div className="bg-emerald-500 transition-all" style={{ width: `${(healthStats.green / healthStats.total) * 100}%` }} />
                            <div className="bg-yellow-400 transition-all" style={{ width: `${(healthStats.yellow / healthStats.total) * 100}%` }} />
                            <div className="bg-red-500 transition-all" style={{ width: `${(healthStats.red / healthStats.total) * 100}%` }} />
                        </div>
                    )}
                </div>
                <span className="text-xs text-slate-400">{healthStats.total} miembros</span>
                {list.nextUpdateDue && (
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ml-2 ${new Date(list.nextUpdateDue) < new Date() ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
                        Próx. revisión: {new Date(list.nextUpdateDue).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                )}
            </div>

            <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100">
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider w-12">#</th>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Contacto / Institución</th>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Cargo</th>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Última Verif.</th>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
                            <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredMembers.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="p-12 text-center text-slate-400">
                                    No se encontraron miembros en esta lista.
                                </td>
                            </tr>
                        ) : (
                            filteredMembers.map((member, index) => (
                                <tr key={member.contactId} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-50 last:border-0">
                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            <span className="text-slate-300 group-hover:text-slate-400 transition-colors cursor-grab">
                                                <GripVertical size={16} />
                                            </span>
                                            <span className="text-sm font-bold text-slate-400">{index + 1}</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-500 font-bold shadow-sm">
                                                {member.contact.nombres[0]}{member.contact.primerApellido[0]}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-800">{member.contact.titulo} {member.contact.nombres} {member.contact.primerApellido}</p>
                                                <p className="text-xs text-slate-400 flex items-center gap-1">
                                                    <Search size={10} /> {member.contact.institucion}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <span className="text-sm text-slate-600 font-medium">{member.cargo || member.contact.cargo || <span className="text-slate-300 italic text-xs">Sin cargo</span>}</span>
                                    </td>
                                    <td className="p-4">
                                        <p className="text-xs font-bold text-slate-700">
                                            {member.lastVerified ? new Date(member.lastVerified).toLocaleDateString() : 'Nunca'}
                                        </p>
                                        <p className="text-[10px] text-slate-400 max-w-[150px] truncate" title={member.lastComment}>
                                            {member.lastComment || 'Sin comentarios'}
                                        </p>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            <div className={`w-2 h-2 rounded-full ${getHealthColor(member.lastVerified)} shadow-sm shadow-black/10`} />
                                            <span className="text-xs font-bold text-slate-500">
                                                {!member.lastVerified ? 'Rojo' :
                                                    getHealthColor(member.lastVerified) === 'bg-emerald-500' ? 'Verde' :
                                                        getHealthColor(member.lastVerified) === 'bg-yellow-500' ? 'Amarillo' : 'Rojo'}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="p-4 text-right">
                                        <div className="flex justify-end gap-2">
                                            {canVerifyMembers && (
                                                <button
                                                    onClick={() => {
                                                        setVerifyingMember(member);
                                                        setShowEditModal(true);
                                                    }}
                                                    className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                                                    title="Verificar y Editar"
                                                >
                                                    <CheckCircle size={18} />
                                                </button>
                                            )}
                                            {canManageLists && (
                                                <button
                                                    onClick={() => handleRemoveMember(member.contactId)}
                                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Add Member Modal */}
            <AnimatePresence>
                {showConsultModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowConsultModal(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.96, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.96, opacity: 0, y: 20 }}
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl relative z-10 overflow-hidden"
                        >
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <div>
                                    <h2 className="text-xl font-bold text-slate-800">Consulta en listas</h2>
                                    <p className="text-sm text-slate-500">
                                        Resultado para: <span className="font-semibold text-slate-700">{searchMember.trim() || 'sin criterio'}</span>
                                    </p>
                                </div>
                                <button onClick={() => setShowConsultModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                    <X size={24} />
                                </button>
                            </div>
                            <div className="p-6 max-h-[75vh] overflow-y-auto space-y-4">
                                {consultingLists ? (
                                    <div className="py-12 text-center text-slate-500">Consultando coincidencias en tus listas...</div>
                                ) : consultationError ? (
                                    <div className="p-4 rounded-2xl border border-red-100 bg-red-50 text-red-700">
                                        {consultationError}
                                    </div>
                                ) : consultationResults.length === 0 ? (
                                    <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 text-center text-slate-500">
                                        No se encontró esta persona en la lista actual ni en otras listas visibles para este usuario.
                                    </div>
                                ) : (
                                    consultationResults.map((result) => {
                                        const fullName = `${result.nombres} ${result.primerApellido} ${result.segundoApellido || ''}`.trim();

                                        return (
                                            <div key={result.id} className="rounded-2xl border border-slate-200 overflow-hidden">
                                                <div className="p-5 bg-slate-50 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                                    <div>
                                                        <h3 className="text-lg font-bold text-slate-800">{fullName}</h3>
                                                        <p className="text-sm text-slate-500">
                                                            {[result.email || 'Sin correo', result.institucion || 'Sin institución'].join(' • ')}
                                                        </p>
                                                        <p className="text-sm text-slate-500 mt-1">
                                                            Cargo base: <span className="font-medium text-slate-700">{result.cargo || 'Sin cargo'}</span>
                                                        </p>
                                                    </div>
                                                    <div className="flex flex-wrap gap-2">
                                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${result.inCurrentList ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                                            {result.inCurrentList ? 'Si esta en esta lista' : 'No esta en esta lista'}
                                                        </span>
                                                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-200 text-slate-700">
                                                            {result.memberships.length} coincidencia{result.memberships.length === 1 ? '' : 's'} en listas
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="divide-y divide-slate-100">
                                                    {result.memberships.map((membership) => (
                                                        <div key={`${result.id}-${membership.listId}`} className="px-5 py-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                                                            <div>
                                                                <p className="text-sm font-bold text-slate-800">{membership.listName}</p>
                                                                <p className="text-xs text-slate-500">
                                                                    {[membership.listCategory || 'Sin categoría', membership.cargo || 'Sin cargo en lista'].join(' • ')}
                                                                </p>
                                                            </div>
                                                            <div className="flex flex-wrap gap-2 items-center">
                                                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${membership.inCurrentList ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                                                                    {membership.inCurrentList ? 'Lista actual' : 'Otra lista'}
                                                                </span>
                                                                <span className="text-xs text-slate-500">
                                                                    Última verificación: {membership.lastVerified ? new Date(membership.lastVerified).toLocaleDateString() : 'Nunca'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
                {showAddModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowAddModal(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden"
                        >
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <h2 className="text-xl font-bold text-slate-800">Agregar Miembro</h2>
                                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                    <Plus className="rotate-45" size={24} />
                                </button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                    <input
                                        type="text"
                                        placeholder="Buscar por nombre, cargo o institución..."
                                        className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all shadow-sm"
                                        value={searchContact}
                                        onChange={(e) => setSearchContact(e.target.value)}
                                        onKeyUp={(e) => e.key === 'Enter' && handleSearchContacts()}
                                    />
                                    <button
                                        onClick={handleSearchContacts}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                                    >
                                        Buscar
                                    </button>
                                </div>

                                <div className="max-h-64 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                    {foundContacts.map(contact => (
                                        <div key={contact.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-blue-50 hover:border-blue-100 transition-all group">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                                                    {contact.nombres[0]}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-slate-800">{contact.nombres} {contact.primerApellido}</p>
                                                    <p className="text-[10px] text-slate-400">{contact.cargo} • {contact.institucion}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleAddMember(contact.id)}
                                                className="p-1.5 bg-blue-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <Plus size={16} />
                                            </button>
                                        </div>
                                    ))}
                                    {foundContacts.length === 0 && searchContact.length >= 3 && (
                                        <p className="text-center py-8 text-slate-400 text-sm">No se encontraron contactos.</p>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {verifyingMember && (
                <ContactEditModal
                    isOpen={showEditModal}
                    onClose={() => {
                        setShowEditModal(false);
                        setVerifyingMember(null);
                    }}
                    contact={verifyingMember.contact as any}
                    listId={parseInt(id!)}
                    listMemberData={{
                        cargo: verifyingMember.cargo,
                        institucion: verifyingMember.institucion,
                        municipio: verifyingMember.municipio,
                        estado: verifyingMember.estado,
                        periodo: verifyingMember.periodo
                    }}
                    allowPhotoEdit={false}
                    onSave={handleVerifyMember}
                />
            )}

            {/* Import Modal */}
            <AnimatePresence>
                {showImportModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowImportModal(false)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl relative z-10 overflow-hidden"
                        >
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                                <div>
                                    <h2 className="text-xl font-bold text-slate-800">Importar a Lista</h2>
                                    <p className="text-sm text-slate-500">Sube un archivo Excel (.xlsx) o CSV</p>
                                </div>
                                <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-slate-600">
                                    <X size={24} />
                                </button>
                            </div>

                            <div className="p-6">
                                <div className="mb-6 p-4 bg-blue-50 border border-blue-100 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                                            <FileSpreadsheet size={20} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-800">¿No tienes el formato?</p>
                                            <p className="text-xs text-slate-500">Descarga la plantilla oficial para empezar</p>
                                        </div>
                                    </div>
                                    <a
                                        href="/api/downloads/Plantilla_Importacion_Contactos.xlsx"
                                        download="Plantilla_Importacion_Contactos.xlsx"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="bg-white text-blue-600 hover:bg-blue-600 hover:text-white border border-blue-200 px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-sm w-full sm:w-auto hover-lift"
                                    >
                                        <Download size={16} />
                                        Descargar Plantilla (Seguro)
                                    </a>
                                </div>

                                {!importResult ? (
                                    <form onSubmit={handleImport} className="space-y-4">
                                        <ImportTemplateGuide />
                                        <ImportColumnMapper
                                            detectedColumns={importPrecheck?.detectedColumns || []}
                                            mapping={importColumnMapping}
                                            onChange={setImportColumnMapping}
                                            remainingMissing={remainingMissingColumns}
                                        />
                                        <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:bg-slate-50 transition-colors relative">
                                            <input
                                                type="file"
                                                accept=".xlsx,.csv"
                                                onChange={(e) => handleImportFileChange(e.target.files?.[0] || null)}
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                            />
                                            <Upload className="mx-auto text-slate-400 mb-2" size={32} />
                                            <p className="text-sm font-medium text-slate-700">
                                                {importFile ? importFile.name : 'Arrastra tu archivo aquí o haz clic'}
                                            </p>
                                            <p className="text-xs text-slate-500 mt-1">Soporta .xlsx y .csv</p>
                                        </div>

                                        {precheckingImport && (
                                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
                                                Revisando columnas del archivo...
                                            </div>
                                        )}

                                        {importPrecheck && !precheckingImport && (
                                            <div className={`rounded-xl border p-4 text-sm ${canImportCurrentFile ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                                                <p className="font-bold">{canImportCurrentFile ? 'Archivo listo para importar' : 'Archivo con observaciones'}</p>
                                                {importPrecheck.missingColumns?.length > 0 && (
                                                    <p className="mt-2 text-xs">Faltan columnas obligatorias: {importPrecheck.missingColumns.join(', ')}</p>
                                                )}
                                                {importPrecheck.detectedColumns?.length > 0 && (
                                                    <p className="mt-2 text-xs">Columnas detectadas: {importPrecheck.detectedColumns.join(', ')}</p>
                                                )}
                                                {importPrecheck.warnings?.length > 0 && (
                                                    <div className="mt-2 space-y-1">
                                                        {importPrecheck.warnings.map((warning: string, index: number) => (
                                                            <p key={index} className="text-xs">{warning}</p>
                                                        ))}
                                                    </div>
                                                )}

                                                {importPrecheck.previewRows?.length > 0 && importPrecheck.detectedColumns?.length > 0 && (
                                                    <div className="mt-4 rounded-xl border border-slate-200 bg-white/70 p-3 text-slate-700">
                                                        <p className="text-xs font-bold uppercase tracking-wide text-slate-600 mb-2">Vista previa de las primeras filas</p>
                                                        <div className="overflow-x-auto">
                                                            <table className="min-w-full text-left text-xs">
                                                                <thead>
                                                                    <tr className="border-b border-slate-200">
                                                                        {importPrecheck.detectedColumns.slice(0, 8).map((column: string) => (
                                                                            <th key={column} className="px-2 py-2 font-semibold text-slate-700 whitespace-nowrap">{column}</th>
                                                                        ))}
                                                                    </tr>
                                                                </thead>
                                                                <tbody>
                                                                    {importPrecheck.previewRows.map((row: Record<string, string>, rowIndex: number) => (
                                                                        <tr key={rowIndex} className="border-b border-slate-100 last:border-0">
                                                                            {importPrecheck.detectedColumns.slice(0, 8).map((column: string) => (
                                                                                <td key={`${rowIndex}-${column}`} className="px-2 py-2 align-top text-slate-600 whitespace-nowrap">{row[column] || '-'}</td>
                                                                            ))}
                                                                        </tr>
                                                                    ))}
                                                                </tbody>
                                                            </table>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        <button
                                            type="submit"
                                            disabled={!canImportCurrentFile || importing || precheckingImport}
                                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {importing ? 'Importando...' : precheckingImport ? 'Validando archivo...' : 'Comenzar Importación'}
                                        </button>
                                    </form>
                                ) : (
                                    <div className="text-center space-y-4">
                                        {importResult.error ? (
                                            <div className="text-red-500 bg-red-50 p-4 rounded-xl border border-red-100">
                                                <p className="font-bold">Error</p>
                                                <p className="text-sm">{importResult.error}</p>
                                                {importResult.details?.missingColumns?.length > 0 && (
                                                    <p className="text-xs mt-2">Faltan columnas: {importResult.details.missingColumns.join(', ')}</p>
                                                )}
                                                {importResult.details?.detectedColumns?.length > 0 && (
                                                    <p className="text-xs mt-2 text-slate-600">Columnas detectadas: {importResult.details.detectedColumns.join(', ')}</p>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="text-green-600 bg-green-50 p-4 rounded-xl border border-green-100">
                                                <p className="font-bold">¡Importación Exitosa!</p>
                                                <p className="text-sm">Se crearon {importResult.createdCount} contactos nuevos.</p>
                                                <p className="text-sm mt-1">Se agregaron {importResult.linkedCount || 0} membresías a esta lista.</p>
                                                {typeof importResult.reusedCount === 'number' && importResult.reusedCount > 0 && (
                                                    <p className="text-sm mt-1">Se reutilizaron {importResult.reusedCount} contactos existentes por coincidencia de correo.</p>
                                                )}
                                                {typeof importResult.enrichedCount === 'number' && importResult.enrichedCount > 0 && (
                                                    <p className="text-sm mt-1">Se enriquecieron {importResult.enrichedCount} contactos existentes con correos o teléfonos adicionales.</p>
                                                )}
                                                {typeof importResult.updatedMembershipCount === 'number' && importResult.updatedMembershipCount > 0 && (
                                                    <p className="text-sm mt-1">Se actualizaron {importResult.updatedMembershipCount} cargos ya existentes dentro de esta lista.</p>
                                                )}
                                                {Array.isArray(importResult.warnings) && importResult.warnings.length > 0 && (
                                                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left">
                                                        <p className="text-xs font-bold text-amber-800">Avisos de importación</p>
                                                        <div className="mt-2 space-y-1">
                                                            {importResult.warnings.map((warning: string, index: number) => (
                                                                <p key={index} className="text-xs text-amber-900">{warning}</p>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                                {importResult.errors && importResult.errors.length > 0 && (
                                                    <p className="text-xs text-red-500 mt-2">Hubo {importResult.errors.length} errores en filas específicas.</p>
                                                )}
                                            </div>
                                        )}
                                        <button
                                            onClick={() => {
                                                setImportResult(null);
                                                setImportPrecheck(null);
                                                setImportColumnMapping({});
                                                setImportFile(null);
                                                setShowImportModal(false);
                                            }}
                                            className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl transition-all"
                                        >
                                            Cerrar
                                        </button>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Edit List Modal */}
            <AnimatePresence>
                {showEditListModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowEditListModal(false)}
                            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-md relative z-10 overflow-hidden"
                        >
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <h2 className="text-xl font-bold text-slate-800">Editar Lista</h2>
                                <button type="button" onClick={() => setShowEditListModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                                    <Edit2 size={24} />
                                </button>
                            </div>
                            <form onSubmit={handleEditList} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Nombre de la Lista</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all font-medium text-slate-700"
                                        value={editListName}
                                        onChange={(e) => setEditListName(e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Categoría (Opcional)</label>
                                    <input
                                        type="text"
                                        className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all font-medium text-slate-700"
                                        value={editListCategory}
                                        onChange={(e) => setEditListCategory(e.target.value)}
                                        placeholder="Ej. VIP, Proveedores, Medios..."
                                    />
                                </div>
                                <div className="pt-4 flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setShowEditListModal(false)}
                                        className="flex-1 px-4 py-2 bg-slate-100 font-bold text-slate-600 rounded-xl hover:bg-slate-200 transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        className="flex-1 px-4 py-2 bg-blue-600 font-bold text-white rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200"
                                    >
                                        Guardar
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
