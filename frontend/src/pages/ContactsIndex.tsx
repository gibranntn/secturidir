import { useState, useEffect } from 'react';
import { request, BASE_URL } from '../api/client';
import { Plus, Search, Edit2, Trash2, Mail, Phone, Building, Upload, X, FileText, FileSpreadsheet, Download } from 'lucide-react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';
import { motion, AnimatePresence } from 'framer-motion';
import DeleteModal from '../components/DeleteModal';
import ContactChannelsEditor, { buildInitialEmails, buildInitialPhones } from '../components/ContactChannelsEditor';
import type { EditableContactEmail, EditableContactPhone } from '../components/ContactChannelsEditor';
import ImportTemplateGuide from '../components/ImportTemplateGuide';
import ImportColumnMapper from '../components/ImportColumnMapper';
import { getRemainingMissingColumns, hasAnyColumnMapping, prevalidateImportFile } from '../utils/importTemplateValidation';
import type { ImportColumnMapping } from '../utils/importTemplateValidation';

interface Contact {
    id: number;
    nombres: string;
    primerApellido: string;
    segundoApellido?: string;
    email: string;
    cargo: string;
    institucion: string;
    celular: string;
    photoUrl?: string;
    rubro?: string;
    titulo?: string;
    cumpleanos?: string;
    asistente?: string;
    emailAsistente?: string;
    municipio?: string;
    estado?: string;
    periodo?: string;
    telefonoOficina?: string;
    contactEmails?: Array<{ email: string; label?: string; isPrimary?: boolean }>;
    contactPhones?: Array<{ number: string; type?: string; isPrimary?: boolean }>;
}

export default function ContactsIndex() {
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Import State
    const [showImportModal, setShowImportModal] = useState(false);
    const [importFile, setImportFile] = useState<File | null>(null);
    const [importing, setImporting] = useState(false);
    const [importResult, setImportResult] = useState<any>(null);
    const [importPrecheck, setImportPrecheck] = useState<any>(null);
    const [importColumnMapping, setImportColumnMapping] = useState<ImportColumnMapping>({});
    const [precheckingImport, setPrecheckingImport] = useState(false);

    // Edit State
    const [editingContact, setEditingContact] = useState<Contact | null>(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editForm, setEditForm] = useState<Partial<Contact>>({});
    const [editPhoto, setEditPhoto] = useState<File | null>(null);
    const [editContactEmails, setEditContactEmails] = useState<EditableContactEmail[]>(buildInitialEmails());
    const [editContactPhones, setEditContactPhones] = useState<EditableContactPhone[]>(buildInitialPhones());

    // Create State
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createForm, setCreateForm] = useState<Partial<Contact>>({});
    const [createPhoto, setCreatePhoto] = useState<File | null>(null);
    const [createContactEmails, setCreateContactEmails] = useState<EditableContactEmail[]>(buildInitialEmails());
    const [createContactPhones, setCreateContactPhones] = useState<EditableContactPhone[]>(buildInitialPhones());

    // Delete Modal State
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<{ id: number; name: string } | null>(null);

    const handleDeleteClick = (contact: Contact) => {
        setItemToDelete({ id: contact.id, name: `${contact.nombres} ${contact.primerApellido}` });
        setDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;
        try {
            await request(`/contacts/${itemToDelete.id}`, { method: 'DELETE' });
            fetchContacts();
        } catch (error) {
            alert('Error al eliminar el contacto');
        }
    };

    // Bulk Actions State
    const [selectedContacts, setSelectedContacts] = useState<number[]>([]);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [availableLists, setAvailableLists] = useState<any[]>([]);
    const [selectedListId, setSelectedListId] = useState<string>('');
    const [assigning, setAssigning] = useState(false);

    const fetchContacts = async () => {
        setLoading(true);
        try {
            const data = await request<any>(`/contacts?page=${page}&limit=10&search=${search}`);
            setContacts(data.contacts);
            setTotalPages(data.totalPages);
        } catch (error) {
            console.error('Error fetching contacts:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchContacts();
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [search, page]);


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
            fetchContacts(); // Refresh list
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

    const handleEditClick = (contact: Contact) => {
        setEditingContact(contact);
        setEditForm(contact);
        setEditContactEmails(buildInitialEmails(contact));
        setEditContactPhones(buildInitialPhones(contact));
        setShowEditModal(true);
    };

    const handleUpdateContact = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingContact) return;

        const formData = new FormData();
        formData.append('nombres', editForm.nombres || '');
        formData.append('primerApellido', editForm.primerApellido || '');
        formData.append('segundoApellido', editForm.segundoApellido || '');
        formData.append('cargo', editForm.cargo || '');
        formData.append('institucion', editForm.institucion || '');
        formData.append('email', editContactEmails.find(item => item.isPrimary)?.email || '');
        formData.append('celular', editContactPhones.find(item => item.type === 'CELULAR')?.number || editContactPhones.find(item => item.isPrimary)?.number || '');
        formData.append('telefonoOficina', editContactPhones.find(item => item.type === 'OFICINA')?.number || '');
        formData.append('rubro', editForm.rubro || '');
        formData.append('titulo', editForm.titulo || '');
        formData.append('cumpleanos', editForm.cumpleanos || '');
        formData.append('asistente', editForm.asistente || '');
        formData.append('emailAsistente', editForm.emailAsistente || '');
        formData.append('municipio', editForm.municipio || '');
        formData.append('estado', editForm.estado || '');
        formData.append('periodo', editForm.periodo || '');
        formData.append('contactEmails', JSON.stringify(editContactEmails));
        formData.append('contactPhones', JSON.stringify(editContactPhones));

        if (editPhoto) {
            formData.append('photo', editPhoto);
        }

        try {
            await request(`/contacts/${editingContact.id}`, {
                method: 'PUT',
                body: formData,
            });
            setShowEditModal(false);
            setEditingContact(null);
            setEditPhoto(null);
            setEditContactEmails(buildInitialEmails());
            setEditContactPhones(buildInitialPhones());
            fetchContacts();
        } catch (error) {
            console.error('Error updating contact:', error);
            alert(error instanceof Error ? error.message : 'Error al actualizar el contacto');
        }
    };

    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState<string | null>(null);

    const handleCreateContact = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreating(true);
        setCreateError(null);

        const formData = new FormData();
        formData.append('nombres', createForm.nombres || '');
        formData.append('primerApellido', createForm.primerApellido || '');
        formData.append('segundoApellido', createForm.segundoApellido || '');
        formData.append('cargo', createForm.cargo || '');
        formData.append('institucion', createForm.institucion || '');
        formData.append('email', createContactEmails.find(item => item.isPrimary)?.email || '');
        formData.append('celular', createContactPhones.find(item => item.type === 'CELULAR')?.number || createContactPhones.find(item => item.isPrimary)?.number || '');
        formData.append('telefonoOficina', createContactPhones.find(item => item.type === 'OFICINA')?.number || '');
        formData.append('rubro', createForm.rubro || '');
        formData.append('titulo', createForm.titulo || '');
        formData.append('cumpleanos', createForm.cumpleanos || '');
        formData.append('asistente', createForm.asistente || '');
        formData.append('emailAsistente', createForm.emailAsistente || '');
        formData.append('municipio', createForm.municipio || '');
        formData.append('estado', createForm.estado || '');
        formData.append('periodo', createForm.periodo || '');
        formData.append('contactEmails', JSON.stringify(createContactEmails));
        formData.append('contactPhones', JSON.stringify(createContactPhones));

        if (createPhoto) {
            formData.append('photo', createPhoto);
        }

        try {
            await request('/contacts', {
                method: 'POST',
                body: formData,
            });
            setShowCreateModal(false);
            setCreateForm({});
            setCreatePhoto(null);
            setCreateContactEmails(buildInitialEmails());
            setCreateContactPhones(buildInitialPhones());
            fetchContacts();
        } catch (error) {
            console.error('Error creating contact:', error);
            setCreateError(error instanceof Error ? error.message : 'Error al crear el contacto. Verifique los datos.');
        } finally {
            setCreating(false);
        }
    };

    // Bulk Actions Logic
    const toggleSelectAll = () => {
        if (selectedContacts.length === contacts.length) {
            setSelectedContacts([]);
        } else {
            setSelectedContacts(contacts.map(c => c.id));
        }
    };

    const toggleSelectContact = (id: number) => {
        if (selectedContacts.includes(id)) {
            setSelectedContacts(selectedContacts.filter(c => c !== id));
        } else {
            setSelectedContacts([...selectedContacts, id]);
        }
    };

    const handleBulkAssignClick = async () => {
        try {
            const data = await request<any>('/lists');
            setAvailableLists(data.lists);
            setShowAssignModal(true);
        } catch (error) {
            console.error('Error fetching lists:', error);
        }
    };

    const handleBulkAssignSubmit = async () => {
        if (!selectedListId) return;
        setAssigning(true);
        try {
            await request(`/lists/${selectedListId}/members`, {
                method: 'POST',
                body: JSON.stringify({ contactIds: selectedContacts })
            });
            setShowAssignModal(false);
            setSelectedContacts([]);
            setSelectedListId('');
            alert('Contactos asignados correctamente');
        } catch (error) {
            console.error('Error assigning contacts:', error);
            alert('Error al asignar contactos');
        } finally {
            setAssigning(false);
        }
    };

    const handleExportExcel = () => {
        const data = contacts.map(c => ({
            Nombre: `${c.nombres} ${c.primerApellido} ${c.segundoApellido || ''}`.trim(),
            Cargo: c.cargo || '-',
            Institución: c.institucion || '-',
            Email: c.email || '-',
            Celular: c.celular || '-',
            Municipio: c.municipio || '-'
        }));
        exportToExcel(data, `Contactos_${new Date().toISOString().split('T')[0]}`);
    };

    const handleExportPDF = () => {
        const headers = ['Nombre', 'Cargo', 'Institución', 'Email', 'Celular'];
        const data = contacts.map(c => [
            `${c.nombres} ${c.primerApellido} ${c.segundoApellido || ''}`.trim(),
            c.cargo || '-',
            c.institucion || '-',
            c.email || '-',
            c.celular || '-'
        ]);
        exportToPDF('Directorio de Contactos', headers, data, `Contactos_${new Date().toISOString().split('T')[0]}`);
    };

    return (
        <div className="space-y-6">
            <DeleteModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="¿Eliminar Contacto?"
                message="Esta acción no se puede deshacer. El contacto será eliminado de todas las listas, eventos y campañas."
                itemName={itemToDelete?.name}
            />
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 gradient-text">Directorio de Contactos</h1>
                    <p className="text-slate-500">Gestiona todos los contactos institucionales</p>
                </div>
                <div className="flex gap-3">
                    {selectedContacts.length > 0 && (
                        <button
                            onClick={handleBulkAssignClick}
                            className="bg-gradient-to-r from-blue-500 to-blue-600 text-white border-0 px-4 py-2 rounded-xl flex items-center gap-2 transition-all font-semibold shadow-lg shadow-blue-500/30 hover-lift animate-scale-in"
                        >
                            <Plus size={20} />
                            Asignar a Lista ({selectedContacts.length})
                        </button>
                    )}
                    <button
                        onClick={handleExportExcel}
                        title="Exportar a Excel"
                        className="bg-white hover:bg-emerald-50 text-emerald-600 border-2 border-emerald-100 p-2.5 rounded-xl transition-all shadow-sm hover-lift"
                    >
                        <FileSpreadsheet size={20} />
                    </button>
                    <button
                        onClick={handleExportPDF}
                        title="Exportar a PDF"
                        className="bg-white hover:bg-red-50 text-red-600 border-2 border-red-100 p-2.5 rounded-xl transition-all shadow-sm hover-lift"
                    >
                        <FileText size={20} />
                    </button>
                    <button
                        onClick={() => setShowImportModal(true)}
                        className="bg-white hover:bg-slate-50 text-slate-700 border-2 border-slate-200 px-4 py-2 rounded-xl flex items-center gap-2 transition-all shadow-sm hover-lift font-semibold"
                    >
                        <Upload size={20} />
                        Importar
                    </button>
                    <button
                        onClick={() => {
                            setCreateForm({});
                            setCreatePhoto(null);
                            setCreateError(null);
                            setCreateContactEmails(buildInitialEmails());
                            setCreateContactPhones(buildInitialPhones());
                            setShowCreateModal(true);
                        }}
                        className="btn-3d btn-3d-primary"
                    >
                        <Plus size={20} />
                        Nuevo Contacto
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="card-3d p-5 bg-white">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-500" size={20} />
                    <input
                        type="text"
                        placeholder="Buscar por nombre, correo o institución..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full box-border pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-0 focus:border-blue-500 focus:bg-white outline-none transition-all font-medium text-slate-700 hover:border-slate-200"
                    />
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200">
                                <th className="p-4 w-10">
                                    <input
                                        type="checkbox"
                                        checked={contacts.length > 0 && selectedContacts.length === contacts.length}
                                        onChange={toggleSelectAll}
                                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                                    />
                                </th>
                                <th className="p-4 font-semibold text-slate-600 text-sm">Nombre</th>
                                <th className="p-4 font-semibold text-slate-600 text-sm">Cargo / Institución</th>
                                <th className="p-4 font-semibold text-slate-600 text-sm">Contacto</th>
                                <th className="p-4 font-semibold text-slate-600 text-sm text-right">Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={4} className="p-8 text-center text-slate-500">Cargando contactos...</td>
                                </tr>
                            ) : contacts.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="p-8 text-center text-slate-500">No se encontraron contactos.</td>
                                </tr>
                            ) : (
                                contacts.map((contact) => (
                                    <motion.tr
                                        key={contact.id}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="border-b border-slate-100 last:border-0 hover:bg-blue-50/50 transition-all group"
                                    >
                                        <td className="p-4">
                                            <input
                                                type="checkbox"
                                                checked={selectedContacts.includes(contact.id)}
                                                onChange={() => toggleSelectContact(contact.id)}
                                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
                                            />
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold overflow-hidden">
                                                    {contact.photoUrl ? (
                                                        <img src={`${BASE_URL}${contact.photoUrl}`} alt={contact.nombres} className="w-full h-full object-cover" />
                                                    ) : (
                                                        contact.nombres.charAt(0)
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-medium text-slate-800">{contact.nombres} {contact.primerApellido}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div className="text-sm text-slate-800 font-medium">{contact.cargo || '-'}</div>
                                            <div className="text-sm text-slate-500 flex items-center gap-1">
                                                <Building size={14} />
                                                {contact.institucion || '-'}
                                            </div>
                                        </td>
                                        <td className="p-4 space-y-1">
                                            {contact.email && (
                                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                                    <Mail size={14} className="text-slate-400" />
                                                    {contact.email}
                                                </div>
                                            )}
                                            {contact.celular && (
                                                <div className="flex items-center gap-2 text-sm text-slate-600">
                                                    <Phone size={14} className="text-slate-400" />
                                                    {contact.celular}
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => handleEditClick(contact)}
                                                    className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteClick(contact)}
                                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </motion.tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="p-4 border-t border-slate-200 flex justify-between items-center bg-slate-50">
                    <button
                        disabled={page === 1}
                        onClick={() => setPage(p => p - 1)}
                        className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all border border-slate-200 hover-lift"
                    >
                        Anterior
                    </button>
                    <span className="text-sm font-medium text-slate-600 bg-white px-4 py-2 rounded-full border border-slate-200">Página {page} de {totalPages}</span>
                    <button
                        disabled={page === totalPages}
                        onClick={() => setPage(p => p + 1)}
                        className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all border border-slate-200 hover-lift"
                    >
                        Siguiente
                    </button>
                </div>
            </div>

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
                                    <h2 className="text-xl font-bold text-slate-800">Importar Contactos</h2>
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
                                                {typeof importResult.enrichedCount === 'number' && importResult.enrichedCount > 0 && (
                                                    <p className="text-sm mt-1">Se enriquecieron {importResult.enrichedCount} contactos existentes con correos o teléfonos adicionales.</p>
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

            {/* Edit Modal */}
            <AnimatePresence>
                {showEditModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowEditModal(false)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                                <h2 className="text-xl font-bold text-slate-800">Editar Contacto</h2>
                                <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600">
                                    <X size={24} />
                                </button>
                            </div>

                            <form onSubmit={handleUpdateContact} className="flex-1 overflow-y-auto p-6 space-y-4">
                                <div className="flex justify-center mb-4">
                                    <div className="relative w-24 h-24 rounded-full bg-slate-100 border-2 border-slate-200 overflow-hidden group cursor-pointer">
                                        {editPhoto ? (
                                            <img src={URL.createObjectURL(editPhoto)} className="w-full h-full object-cover" />
                                        ) : editForm.photoUrl ? (
                                            <img src={`${BASE_URL}${editForm.photoUrl}`} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                <Upload size={24} />
                                            </div>
                                        )}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => setEditPhoto(e.target.files?.[0] || null)}
                                            className="absolute inset-0 opacity-0 cursor-pointer"
                                        />
                                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs">
                                            Cambiar Foto
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="col-span-1">
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Título</label>
                                        <input
                                            type="text"
                                            value={editForm.titulo || ''}
                                            onChange={e => setEditForm({ ...editForm, titulo: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            placeholder="Dr./Lic."
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Nombre(s)</label>
                                        <input
                                            type="text"
                                            value={editForm.nombres || ''}
                                            onChange={e => setEditForm({ ...editForm, nombres: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Primer Apellido</label>
                                        <input
                                            type="text"
                                            value={editForm.primerApellido || ''}
                                            onChange={e => setEditForm({ ...editForm, primerApellido: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Segundo Apellido</label>
                                        <input
                                            type="text"
                                            value={editForm.segundoApellido || ''}
                                            onChange={e => setEditForm({ ...editForm, segundoApellido: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Cargo</label>
                                        <input
                                            type="text"
                                            value={editForm.cargo || ''}
                                            onChange={e => setEditForm({ ...editForm, cargo: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Institución</label>
                                        <input
                                            type="text"
                                            value={editForm.institucion || ''}
                                            onChange={e => setEditForm({ ...editForm, institucion: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Rubro / Categoría</label>
                                    <input
                                        type="text"
                                        value={editForm.rubro || ''}
                                        onChange={e => setEditForm({ ...editForm, rubro: e.target.value })}
                                        className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>

                                <ContactChannelsEditor
                                    emails={editContactEmails}
                                    phones={editContactPhones}
                                    onEmailsChange={setEditContactEmails}
                                    onPhonesChange={setEditContactPhones}
                                />

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Cumpleaños</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <select
                                                value={editForm.cumpleanos ? new Date(editForm.cumpleanos).getUTCDate() : ''}
                                                onChange={(e) => {
                                                    const day = parseInt(e.target.value);
                                                    const currentDate = editForm.cumpleanos ? new Date(editForm.cumpleanos) : new Date(2000, 0, 1);
                                                    currentDate.setUTCFullYear(2000);
                                                    currentDate.setUTCDate(day);
                                                    setEditForm({ ...editForm, cumpleanos: currentDate.toISOString() });
                                                }}
                                                className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            >
                                                <option value="">Día</option>
                                                {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                                                    <option key={d} value={d}>{d}</option>
                                                ))}
                                            </select>
                                            <select
                                                value={editForm.cumpleanos ? new Date(editForm.cumpleanos).getUTCMonth() : ''}
                                                onChange={(e) => {
                                                    const month = parseInt(e.target.value);
                                                    const currentDate = editForm.cumpleanos ? new Date(editForm.cumpleanos) : new Date(2000, 0, 1);
                                                    currentDate.setUTCFullYear(2000);
                                                    currentDate.setUTCMonth(month);
                                                    setEditForm({ ...editForm, cumpleanos: currentDate.toISOString() });
                                                }}
                                                className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            >
                                                <option value="">Mes</option>
                                                {['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'].map((m, i) => (
                                                    <option key={i} value={i}>{m}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Periodo</label>
                                        <input
                                            type="text"
                                            value={editForm.periodo || ''}
                                            onChange={e => setEditForm({ ...editForm, periodo: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Municipio</label>
                                        <input
                                            type="text"
                                            value={editForm.municipio || ''}
                                            onChange={e => setEditForm({ ...editForm, municipio: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                                        <input
                                            type="text"
                                            value={editForm.estado || ''}
                                            onChange={e => setEditForm({ ...editForm, estado: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="border-t border-slate-100 pt-4 mt-2">
                                    <h3 className="text-sm font-bold text-slate-800 mb-3">Datos del Asistente</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre Asistente</label>
                                            <input
                                                type="text"
                                                value={editForm.asistente || ''}
                                                onChange={e => setEditForm({ ...editForm, asistente: e.target.value })}
                                                className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Email Asistente</label>
                                            <input
                                                type="email"
                                                value={editForm.emailAsistente || ''}
                                                onChange={e => setEditForm({ ...editForm, emailAsistente: e.target.value })}
                                                className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </form>

                            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                                <button
                                    onClick={() => setShowEditModal(false)}
                                    className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleUpdateContact}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                                >
                                    Guardar Cambios
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Assign List Modal */}
            <AnimatePresence>
                {showAssignModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowAssignModal(false)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl relative z-10 overflow-hidden"
                        >
                            <div className="p-6 border-b border-slate-100">
                                <h2 className="text-xl font-bold text-slate-800">Asignar a Lista</h2>
                                <p className="text-sm text-slate-500">Selecciona la lista destino para {selectedContacts.length} contactos</p>
                            </div>

                            <div className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Lista</label>
                                    <select
                                        value={selectedListId}
                                        onChange={(e) => setSelectedListId(e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    >
                                        <option value="">Seleccionar lista...</option>
                                        {availableLists.map((list: any) => (
                                            <option key={list.id} value={list.id}>{list.name}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="flex justify-end gap-3 pt-2">
                                    <button
                                        onClick={() => setShowAssignModal(false)}
                                        className="px-4 py-2 text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={handleBulkAssignSubmit}
                                        disabled={!selectedListId || assigning}
                                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
                                    >
                                        {assigning ? 'Asignando...' : 'Asignar Contactos'}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Create Contact Modal */}
            <AnimatePresence>
                {showCreateModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowCreateModal(false)}
                            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                                <h2 className="text-xl font-bold text-slate-800">Nuevo Contacto</h2>
                                <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                                    <X size={24} />
                                </button>
                            </div>

                            {createError && (
                                <div className="px-6 pt-4">
                                    <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm border border-red-100">
                                        {createError}
                                    </div>
                                </div>
                            )}

                            <form onSubmit={handleCreateContact} className="flex-1 overflow-y-auto p-6 space-y-4">
                                <div className="flex justify-center mb-4">
                                    <div className="relative w-24 h-24 rounded-full bg-slate-100 border-2 border-slate-200 overflow-hidden group cursor-pointer">
                                        {createPhoto ? (
                                            <img src={URL.createObjectURL(createPhoto)} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-slate-400">
                                                <Upload size={24} />
                                            </div>
                                        )}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => setCreatePhoto(e.target.files?.[0] || null)}
                                            className="absolute inset-0 opacity-0 cursor-pointer"
                                        />
                                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs">
                                            Subir Foto
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-4">
                                    <div className="col-span-1">
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Título</label>
                                        <input
                                            type="text"
                                            value={createForm.titulo || ''}
                                            onChange={e => setCreateForm({ ...createForm, titulo: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            placeholder="Dr./Lic."
                                        />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Nombre(s)</label>
                                        <input
                                            type="text"
                                            value={createForm.nombres || ''}
                                            onChange={e => setCreateForm({ ...createForm, nombres: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Primer Apellido</label>
                                        <input
                                            type="text"
                                            value={createForm.primerApellido || ''}
                                            onChange={e => setCreateForm({ ...createForm, primerApellido: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Segundo Apellido</label>
                                        <input
                                            type="text"
                                            value={createForm.segundoApellido || ''}
                                            onChange={e => setCreateForm({ ...createForm, segundoApellido: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Cargo</label>
                                        <input
                                            type="text"
                                            value={createForm.cargo || ''}
                                            onChange={e => setCreateForm({ ...createForm, cargo: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Institución</label>
                                        <input
                                            type="text"
                                            value={createForm.institucion || ''}
                                            onChange={e => setCreateForm({ ...createForm, institucion: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Rubro / Categoría</label>
                                    <input
                                        type="text"
                                        value={createForm.rubro || ''}
                                        onChange={e => setCreateForm({ ...createForm, rubro: e.target.value })}
                                        className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    />
                                </div>

                                <ContactChannelsEditor
                                    emails={createContactEmails}
                                    phones={createContactPhones}
                                    onEmailsChange={setCreateContactEmails}
                                    onPhonesChange={setCreateContactPhones}
                                />

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Cumpleaños</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <select
                                                value={createForm.cumpleanos ? new Date(createForm.cumpleanos).getUTCDate() : ''}
                                                onChange={(e) => {
                                                    const day = parseInt(e.target.value);
                                                    const currentDate = createForm.cumpleanos ? new Date(createForm.cumpleanos) : new Date(2000, 0, 1);
                                                    currentDate.setUTCFullYear(2000); // Default leap year
                                                    currentDate.setUTCDate(day);
                                                    setCreateForm({ ...createForm, cumpleanos: currentDate.toISOString() });
                                                }}
                                                className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            >
                                                <option value="">Día</option>
                                                {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                                                    <option key={d} value={d}>{d}</option>
                                                ))}
                                            </select>
                                            <select
                                                value={createForm.cumpleanos ? new Date(createForm.cumpleanos).getUTCMonth() : ''}
                                                onChange={(e) => {
                                                    const month = parseInt(e.target.value);
                                                    const currentDate = createForm.cumpleanos ? new Date(createForm.cumpleanos) : new Date(2000, 0, 1);
                                                    currentDate.setUTCFullYear(2000);
                                                    currentDate.setUTCMonth(month);
                                                    setCreateForm({ ...createForm, cumpleanos: currentDate.toISOString() });
                                                }}
                                                className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            >
                                                <option value="">Mes</option>
                                                {['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'].map((m, i) => (
                                                    <option key={i} value={i}>{m}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Periodo</label>
                                        <input
                                            type="text"
                                            value={createForm.periodo || ''}
                                            onChange={e => setCreateForm({ ...createForm, periodo: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Municipio</label>
                                        <input
                                            type="text"
                                            value={createForm.municipio || ''}
                                            onChange={e => setCreateForm({ ...createForm, municipio: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                                        <input
                                            type="text"
                                            value={createForm.estado || ''}
                                            onChange={e => setCreateForm({ ...createForm, estado: e.target.value })}
                                            className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                        />
                                    </div>
                                </div>

                                <div className="border-t border-slate-100 pt-4 mt-2">
                                    <h3 className="text-sm font-bold text-slate-800 mb-3">Datos del Asistente</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Nombre Asistente</label>
                                            <input
                                                type="text"
                                                value={createForm.asistente || ''}
                                                onChange={e => setCreateForm({ ...createForm, asistente: e.target.value })}
                                                className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-slate-700 mb-1">Email Asistente</label>
                                            <input
                                                type="email"
                                                value={createForm.emailAsistente || ''}
                                                onChange={e => setCreateForm({ ...createForm, emailAsistente: e.target.value })}
                                                className="w-full box-border px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </form>

                            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                                <button
                                    onClick={() => setShowCreateModal(false)}
                                    disabled={creating}
                                    className="px-4 py-2 text-slate-600 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                                >
                                    Cancelar
                                </button>
                                <button
                                    onClick={handleCreateContact}
                                    disabled={creating}
                                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                    {creating ? 'Creando...' : 'Crear Contacto'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div >
    );
}
