import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { request, BASE_URL, ApiError } from '../api/client';
import { ArrowLeft, Users, UserPlus, Share2, Clock, CheckCircle, Filter, ScanLine, FileSpreadsheet, FileText, Link as LinkIcon, Search, Copy, Send } from 'lucide-react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';

interface Event {
    id: number;
    name: string;
    date: string;
    guests: Guest[];
    scannerAccess?: Array<{
        userId: number;
        user: {
            id: number;
            name: string;
            email: string;
            role: string;
        };
    }>;
}

interface Guest {
    id: number;
    status: string;
    notes?: string;
    contacted: boolean;
    confirmationMethod?: string;
    lastContactedAt?: string;
    confirmedAt?: string;
    declinedAt?: string;
    attendedAt?: string;
    qrToken?: string;
    history?: Array<{
        id: number;
        action: string;
        method?: string;
        comment?: string;
        createdAt: string;
        createdByUser?: {
            id: number;
            name: string;
            email: string;
        };
    }>;
    contact: {
        nombres: string;
        primerApellido: string;
        email: string;
        photoUrl?: string;
    };
    assignedUser?: {
        id: number;
        name: string;
    };
}

interface List {
    id: number;
    name: string;
}

interface ContactOption {
    id: number;
    nombres: string;
    primerApellido: string;
    email?: string;
}

interface CurrentUser {
    id: number;
    name: string;
    role: string;
}

interface EventUser {
    id: number;
    name: string;
    email?: string;
    role: string;
}

export default function EventDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [event, setEvent] = useState<Event | null>(null);
    const [loading, setLoading] = useState(true);
    const [lists, setLists] = useState<List[]>([]);
    const [users, setUsers] = useState<EventUser[]>([]);
    const [selectedLists, setSelectedLists] = useState<number[]>([]);
    const [selectedContacts, setSelectedContacts] = useState<number[]>([]);
    const [contacts, setContacts] = useState<ContactOption[]>([]);
    const [contactSearch, setContactSearch] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showDistributeModal, setShowDistributeModal] = useState(false);
    const [showScannerModal, setShowScannerModal] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [resendingInvitationId, setResendingInvitationId] = useState<number | null>(null);
    const [scannerUserIds, setScannerUserIds] = useState<number[]>([]);
    const [savingScanners, setSavingScanners] = useState(false);

    // New State for Filtering and User Context
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
    const [myGuestsOnly, setMyGuestsOnly] = useState(false);
    const [guestStatusFilter, setGuestStatusFilter] = useState<'ALL' | 'PENDING' | 'CONFIRMED' | 'DECLINED' | 'ATTENDED' | 'NO_RESPONSE' | 'CALLBACK'>('ALL');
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
        // Fetch current user info to set default filter state
        const token = localStorage.getItem('token');
        if (token) {
            try {
                // Decode token manually or better, fetch /auth/me if available. 
                // For now, let's assume we can get user ID from local storage or a simple profile endpoint.
                // If you don't have /auth/me, we'll try to persist user info on login.
                // Assuming we stored user info or reuse a simple fetch:
                const storedUser = localStorage.getItem('user');
                if (storedUser) {
                    const parsed = JSON.parse(storedUser);
                    setCurrentUser(parsed);
                    // Default to true if standard user
                    if (parsed.role === 'STANDARD') {
                        setMyGuestsOnly(true);
                    }
                }
            } catch (e) {
                console.error("Error parsing user info", e);
            }
        }
    }, []);

    const fetchEvent = async () => {
        try {
            const data = await request<Event>(`/events/${id}`);
            setEvent(data);
        } catch (error) {
            console.error('Error fetching event:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvent();
        request<{ lists: List[] }>('/lists')
            .then(data => setLists(data.lists))
            .catch(err => console.error('Error loading lists:', err));
        request<any>('/contacts')
            .then(data => setContacts(data.contacts || data))
            .catch(err => console.error('Error loading contacts:', err));
    }, [id]);

    useEffect(() => {
        if (!currentUser || currentUser.role !== 'ADMIN') return;

        request<Array<{ id: number; name: string; role: string }>>('/users')
            .then(data => {
                setUsers(data.filter((user: any) => user.role !== 'ADMIN'));
            })
            .catch(err => {
                console.error('Error loading users:', err);
            });
    }, [currentUser]);

    const handleAddGuests = async () => {
        if (selectedLists.length === 0 && selectedContacts.length === 0) return;
        setProcessing(true);
        setPageMessage(null);
        try {
            await request(`/events/${id}/guests`, {
                method: 'POST',
                body: JSON.stringify({ listIds: selectedLists, contactIds: selectedContacts })
            });
            await fetchEvent();
            setShowAddModal(false);
            setSelectedLists([]);
            setSelectedContacts([]);
            setContactSearch('');
            setPageMessage({ type: 'success', text: 'Invitados agregados correctamente.' });
        } catch (error) {
            alert(getActionErrorMessage(error, 'No se pudieron agregar invitados.'));
        } finally {
            setProcessing(false);
        }
    };

    const handleDistribute = () => {
        if (users.length === 0) {
            alert('No hay usuarios disponibles para distribuir.');
            return;
        }
        setShowDistributeModal(true);
    };

    const confirmDistribute = async () => {
        setProcessing(true);
        setPageMessage(null);
        try {
            await request('/events/distribute-guests', {
                method: 'POST',
                body: JSON.stringify({
                    eventId: Number(id),
                    userIds: users.map(u => u.id)
                })
            });
            await fetchEvent();
            setShowDistributeModal(false);
            setPageMessage({ type: 'success', text: 'Invitados distribuidos correctamente.' });
        } catch (error) {
            alert(getActionErrorMessage(error, 'No se pudieron distribuir invitados.'));
        } finally {
            setProcessing(false);
        }
    };

    const [showEditGuestModal, setShowEditGuestModal] = useState(false);
    const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
    const [editFormData, setEditFormData] = useState({
        status: 'PENDING',
        notes: '',
        contacted: false,
        confirmationMethod: '',
        comment: ''
    });

    const handleEditGuest = (guest: Guest) => {
        setSelectedGuest(guest);
        setEditFormData({
            status: guest.status,
            notes: guest.notes || '',
            contacted: guest.contacted,
            confirmationMethod: guest.confirmationMethod || '',
            comment: ''
        });
        setShowEditGuestModal(true);
    };

    const handleUpdateGuest = async () => {
        if (!selectedGuest) return;
        setProcessing(true);
        setPageMessage(null);
        try {
            await request(`/events/${id}/guests/${selectedGuest.id}`, {
                method: 'PUT',
                body: JSON.stringify(editFormData)
            });
            await fetchEvent();
            setShowEditGuestModal(false);
            setPageMessage({ type: 'success', text: 'Seguimiento del invitado actualizado.' });
        } catch (error) {
            console.error(error);
            alert(getActionErrorMessage(error, 'No se pudo actualizar el invitado.'));
        } finally {
            setProcessing(false);
        }
    };

    if (loading) return <div className="p-12 text-center text-slate-500">Cargando evento...</div>;
    if (!event) return <div className="p-12 text-center text-red-500">Evento no encontrado</div>;

    const baseGuests = myGuestsOnly && currentUser
        ? event.guests.filter(g => g.assignedUser?.id === currentUser.id)
        : event.guests;
    const filteredGuests = guestStatusFilter === 'ALL'
        ? baseGuests
        : baseGuests.filter((guest) => guest.status === guestStatusFilter);
    const scannerIds = event.scannerAccess?.map((item) => item.userId) || [];
    const canScanThisEvent = currentUser?.role === 'ADMIN' || scannerIds.includes(currentUser?.id || 0);
    const invitationBaseUrl = `${BASE_URL.replace(/\/$/, '')}${import.meta.env.BASE_URL || '/'}`.replace(/\/$/, '');
    const guestStats = {
        total: baseGuests.length,
        confirmed: baseGuests.filter((guest) => guest.status === 'CONFIRMED').length,
        declined: baseGuests.filter((guest) => guest.status === 'DECLINED').length,
        attended: baseGuests.filter((guest) => guest.status === 'ATTENDED').length,
        pending: baseGuests.filter((guest) => guest.status === 'PENDING' || guest.status === 'NO_RESPONSE' || guest.status === 'CALLBACK').length,
        noResponse: baseGuests.filter((guest) => guest.status === 'NO_RESPONSE').length,
        callback: baseGuests.filter((guest) => guest.status === 'CALLBACK').length
    };
    const statusFilters = [
        { key: 'ALL', label: 'Todos', count: guestStats.total },
        { key: 'PENDING', label: 'Pendientes', count: guestStats.pending },
        { key: 'CONFIRMED', label: 'Confirmados', count: guestStats.confirmed },
        { key: 'DECLINED', label: 'No asistirán', count: guestStats.declined },
        { key: 'ATTENDED', label: 'Asistieron', count: guestStats.attended },
        { key: 'NO_RESPONSE', label: 'Sin respuesta', count: guestStats.noResponse },
        { key: 'CALLBACK', label: 'Llamar después', count: guestStats.callback }
    ] as const;

    const getGuestStatusBadge = (guest: Guest) => {
        if (guest.status === 'ATTENDED') return 'bg-blue-100 text-blue-800';
        if (guest.status === 'CONFIRMED') return 'bg-green-100 text-green-800';
        if (guest.status === 'DECLINED') return 'bg-red-100 text-red-800';
        if (guest.status === 'NO_RESPONSE') return 'bg-slate-200 text-slate-700';
        if (guest.status === 'CALLBACK') return 'bg-amber-100 text-amber-800';
        return 'bg-yellow-100 text-yellow-800';
    };

    const getGuestStatusLabel = (guest: Guest) => {
        if (guest.status === 'ATTENDED') return 'Asistió';
        if (guest.status === 'CONFIRMED') return 'Confirmado';
        if (guest.status === 'DECLINED') return 'No asistirá';
        if (guest.status === 'NO_RESPONSE') return 'Sin respuesta';
        if (guest.status === 'CALLBACK') return 'Llamar después';
        return 'Pendiente';
    };

    const buildGuestsExportRows = () => {
        return filteredGuests.map((guest) => ({
            Nombre: `${guest.contact.nombres} ${guest.contact.primerApellido}`.trim(),
            Correo: guest.contact.email || '',
            Estado: getGuestStatusLabel(guest),
            Medio: guest.confirmationMethod || '',
            Contactado: guest.contacted ? 'Sí' : 'No',
            Asignado: guest.assignedUser?.name || 'Sin asignar',
            Ultimo_Contacto: guest.lastContactedAt ? new Date(guest.lastContactedAt).toLocaleString() : '',
            Confirmado_El: guest.confirmedAt ? new Date(guest.confirmedAt).toLocaleString() : '',
            Asistio_El: guest.attendedAt ? new Date(guest.attendedAt).toLocaleString() : '',
            Nota: guest.notes || ''
        }));
    };

    const handleExportGuestsExcel = () => {
        exportToExcel(buildGuestsExportRows(), `Evento_${event.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`);
    };

    const handleExportGuestsPDF = () => {
        const rows = filteredGuests.map((guest) => ([
            `${guest.contact.nombres} ${guest.contact.primerApellido}`.trim(),
            guest.contact.email || '',
            getGuestStatusLabel(guest),
            guest.confirmationMethod || '',
            guest.assignedUser?.name || 'Sin asignar'
        ]));
        exportToPDF(
            `Invitados del evento: ${event.name}`,
            ['Nombre', 'Correo', 'Estado', 'Medio', 'Asignado'],
            rows,
            `Evento_${event.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`,
            'landscape'
        );
    };

    const openScannerModal = async () => {
        if (currentUser?.role !== 'ADMIN') return;
        try {
            const ids = await request<number[]>(`/events/${id}/scanners`);
            setScannerUserIds(ids);
            setShowScannerModal(true);
        } catch (error) {
            alert('Error al cargar escaneadores.');
        }
    };

    const toggleScannerUser = (userId: number) => {
        setScannerUserIds((prev) => prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]);
    };

    const saveScannerUsers = async () => {
        setSavingScanners(true);
        setPageMessage(null);
        try {
            await request(`/events/${id}/scanners`, {
                method: 'PUT',
                body: JSON.stringify({ userIds: scannerUserIds })
            });
            await fetchEvent();
            setShowScannerModal(false);
            setPageMessage({ type: 'success', text: 'Escaneadores guardados correctamente.' });
        } catch (error) {
            alert(getActionErrorMessage(error, 'No se pudieron guardar los escaneadores.'));
        } finally {
            setSavingScanners(false);
        }
    };

    const existingGuestIds = new Set(event.guests.map((guest) => guest.contact?.email?.trim().toLowerCase() || `contact-${guest.id}`));
    const filteredContacts = contacts.filter((contact) => {
        const fullName = `${contact.nombres} ${contact.primerApellido}`.toLowerCase();
        const email = (contact.email || '').toLowerCase();
        const search = contactSearch.trim().toLowerCase();
        const alreadyAddedKey = contact.email?.trim().toLowerCase() || `contact-${contact.id}`;
        if (existingGuestIds.has(alreadyAddedKey)) return false;
        if (!search) return true;
        return fullName.includes(search) || email.includes(search);
    });

    const buildInvitationUrl = (guest: Guest) => {
        if (!guest.qrToken) return '';
        return `${invitationBaseUrl}/invitation/${guest.qrToken}`;
    };

    const copyInvitationUrl = async (guest: Guest) => {
        const url = buildInvitationUrl(guest);
        if (!url) {
            alert('Este invitado aún no tiene liga personal.');
            return;
        }

        try {
            await navigator.clipboard.writeText(url);
            alert('Liga personal copiada al portapapeles.');
        } catch (error) {
            alert('No se pudo copiar la liga.');
        }
    };

    const resendInvitation = async (guest: Guest) => {
        setResendingInvitationId(guest.id);
        setPageMessage(null);
        try {
            await request(`/events/${id}/guests/${guest.id}/resend`, {
                method: 'POST'
            });
            await fetchEvent();
            setPageMessage({ type: 'success', text: 'Invitación reenviada correctamente.' });
        } catch (error) {
            alert(getActionErrorMessage(error, 'No se pudo reenviar la invitación.'));
        } finally {
            setResendingInvitationId(null);
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
            {pageMessage && (
                <div className={`rounded-2xl border p-4 text-sm ${pageMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                    {pageMessage.text}
                </div>
            )}
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/events')} className="p-2 hover:bg-slate-100 rounded-full transition-all hover-scale">
                        <ArrowLeft size={20} className="text-slate-600" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 gradient-text">{event.name}</h1>
                        <p className="text-slate-500 text-sm flex items-center gap-2">
                            <Clock size={14} />
                            {new Date(event.date).toLocaleString()}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setShowAddModal(true)}
                        className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-2 text-sm font-medium"
                    >
                        <UserPlus size={16} />
                        Agregar Invitados
                    </button>
                    <button
                        onClick={handleDistribute}
                        className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition-colors flex items-center gap-2 text-sm font-medium"
                    >
                        <Share2 size={16} />
                        Distribuir
                    </button>
                    {currentUser?.role === 'ADMIN' && (
                        <button
                            onClick={openScannerModal}
                            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-2 text-sm font-medium"
                        >
                            <ScanLine size={16} />
                            Escaneadores
                        </button>
                    )}
                    {canScanThisEvent && (
                        <button
                            onClick={() => navigate(`/events/${id}/scan`)}
                            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-2 text-sm font-medium"
                        >
                            <ScanLine size={16} />
                            Escanear QR
                        </button>
                    )}
                    <button
                        onClick={handleExportGuestsExcel}
                        className="px-4 py-2 bg-white border border-slate-200 text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors flex items-center gap-2 text-sm font-medium"
                    >
                        <FileSpreadsheet size={16} />
                        Excel
                    </button>
                    <button
                        onClick={handleExportGuestsPDF}
                        className="px-4 py-2 bg-white border border-slate-200 text-red-600 rounded-lg hover:bg-red-50 transition-colors flex items-center gap-2 text-sm font-medium"
                    >
                        <FileText size={16} />
                        PDF
                    </button>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="card-3d p-3 bg-white flex items-center gap-2 justify-between">
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        onClick={() => setMyGuestsOnly(!myGuestsOnly)}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all hover-lift ${myGuestsOnly
                                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30'
                                : 'bg-white border-2 border-slate-200 text-slate-600 hover:border-blue-300'
                            }`}
                    >
                        <Filter size={14} />
                        {myGuestsOnly ? 'Viendo solo mis asignados' : 'Ver todos los invitados'}
                    </button>
                    <div className="flex flex-wrap gap-2">
                        {statusFilters.map((filter) => {
                            const isActive = guestStatusFilter === filter.key;
                            return (
                                <button
                                    key={filter.key}
                                    onClick={() => setGuestStatusFilter(filter.key)}
                                    className={`px-3 py-2 rounded-xl text-sm font-semibold transition-all ${isActive
                                            ? 'bg-slate-800 text-white shadow-lg shadow-slate-800/20'
                                            : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                                        }`}
                                >
                                    {filter.label} ({filter.count})
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div className="text-sm font-medium text-slate-600">
                    <span className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full border border-blue-100">
                        {filteredGuests.length} de {baseGuests.length} invitados
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                    { label: 'Invitados', value: guestStats.total, tone: 'slate' },
                    { label: 'Pendientes', value: guestStats.pending, tone: 'amber' },
                    { label: 'Confirmados', value: guestStats.confirmed, tone: 'emerald' },
                    { label: 'No asistirán', value: guestStats.declined, tone: 'rose' },
                    { label: 'Asistieron', value: guestStats.attended, tone: 'blue' }
                ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{item.label}</div>
                        <div className={`mt-2 text-3xl font-black ${
                            item.tone === 'emerald' ? 'text-emerald-600' :
                            item.tone === 'rose' ? 'text-rose-600' :
                            item.tone === 'blue' ? 'text-blue-600' :
                            item.tone === 'amber' ? 'text-amber-600' :
                            'text-slate-800'
                        }`}>
                            {item.value}
                        </div>
                    </div>
                ))}
            </div>

            {/* Guests List */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                    <h2 className="font-semibold text-slate-700 flex items-center gap-2">
                        <Users size={18} className="text-slate-400" />
                        Lista de Invitados
                    </h2>
                </div>

                {filteredGuests.length === 0 ? (
                    <div className="p-12 text-center text-slate-500">
                        {myGuestsOnly
                            ? "No tienes invitados asignados."
                            : "No hay invitados aún."}
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Nombre</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Contacto</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Estado</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Seguimiento</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Asignado a</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredGuests.map(guest => (
                                    <tr key={guest.id} className="hover:bg-blue-50/50 transition-all group">
                                        <td className="px-6 py-4 text-sm font-medium text-slate-800">
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 overflow-hidden rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold">
                                                    {guest.contact.photoUrl ? (
                                                        <img src={`${BASE_URL}${guest.contact.photoUrl}`} alt={guest.contact.nombres} className="h-full w-full object-cover" />
                                                    ) : (
                                                        `${guest.contact.nombres.charAt(0)}${guest.contact.primerApellido.charAt(0)}`
                                                    )}
                                                </div>
                                                <div>
                                                    <div>{guest.contact.nombres} {guest.contact.primerApellido}</div>
                                                    {guest.notes && (
                                                        <div className="text-xs text-slate-500 mt-1 italic max-w-xs truncate">
                                                            Nota: {guest.notes}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            {guest.contact.email}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getGuestStatusBadge(guest)}`}>
                                                {getGuestStatusLabel(guest)}
                                            </span>
                                            {guest.confirmationMethod && (
                                                <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                                    gestionado por {guest.confirmationMethod}
                                                </div>
                                            )}
                                            {guest.confirmedAt && (
                                                <div className="text-xs text-slate-400 mt-1">
                                                    Confirmó: {new Date(guest.confirmedAt).toLocaleString()}
                                                </div>
                                            )}
                                            {guest.attendedAt && (
                                                <div className="text-xs text-slate-400 mt-1">
                                                    Ingresó: {new Date(guest.attendedAt).toLocaleString()}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            {guest.contacted ? (
                                                <div className="space-y-1">
                                                    <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                                                        <CheckCircle size={14} />
                                                        Ya contactado
                                                    </span>
                                                    {guest.lastContactedAt && (
                                                        <div className="text-xs text-slate-400">
                                                            {new Date(guest.lastContactedAt).toLocaleString()}
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-400">Sin contactar</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            {guest.assignedUser ? (
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                                                    {guest.assignedUser.name}
                                                </span>
                                            ) : (
                                                <span className="text-slate-400 italic">Sin asignar</span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => handleEditGuest(guest)}
                                                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                            >
                                                Gestionar
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-scale-in">
                        <h3 className="text-lg font-bold text-slate-800 gradient-text">Agregar Invitados</h3>
                        <p className="text-sm text-slate-500">Puedes importar desde listas y también agregar contactos individuales que aún no estén en el evento.</p>

                        <div className="space-y-4">
                            <div>
                                <div className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">Listas</div>
                                <div className="max-h-44 overflow-y-auto border rounded-lg p-2 space-y-1">
                                    {lists.map(list => (
                                        <label key={list.id} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={selectedLists.includes(list.id)}
                                                onChange={(e) => {
                                                    if (e.target.checked) setSelectedLists([...selectedLists, list.id]);
                                                    else setSelectedLists(selectedLists.filter(id => id !== list.id));
                                                }}
                                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-slate-700">{list.name}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">Contactos individuales</div>
                                <div className="relative mb-2">
                                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={contactSearch}
                                        onChange={(e) => setContactSearch(e.target.value)}
                                        placeholder="Buscar contacto por nombre o correo..."
                                        className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div className="max-h-52 overflow-y-auto border rounded-lg p-2 space-y-1">
                                    {filteredContacts.length === 0 ? (
                                        <div className="p-3 text-sm text-slate-400">No hay contactos disponibles con ese filtro.</div>
                                    ) : (
                                        filteredContacts.map((contact) => (
                                            <label key={contact.id} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedContacts.includes(contact.id)}
                                                    onChange={(e) => {
                                                        if (e.target.checked) setSelectedContacts([...selectedContacts, contact.id]);
                                                        else setSelectedContacts(selectedContacts.filter((id) => id !== contact.id));
                                                    }}
                                                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                />
                                                <div className="min-w-0">
                                                    <div className="text-sm text-slate-700 truncate">{contact.nombres} {contact.primerApellido}</div>
                                                    <div className="text-xs text-slate-400 truncate">{contact.email || 'Sin correo'}</div>
                                                </div>
                                            </label>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setShowAddModal(false)}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleAddGuests}
                                disabled={processing || (selectedLists.length === 0 && selectedContacts.length === 0)}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
                            >
                                {processing ? 'Agregando...' : 'Agregar Seleccionados'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Distribute Modal */}
            {showDistributeModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 animate-scale-in">
                        <h3 className="text-lg font-bold text-slate-800 gradient-text">Distribuir Invitados</h3>
                        <p className="text-slate-600">
                            Se distribuirán los invitados equitativamente entre <strong>{users.length} usuarios</strong>.
                        </p>
                        <div className="bg-blue-50 p-4 rounded-lg text-sm text-blue-800">
                            Esta acción asignará automáticamente los invitados sin asignar a los usuarios disponibles.
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setShowDistributeModal(false)}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={confirmDistribute}
                                disabled={processing}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
                            >
                                {processing ? 'Distribuyendo...' : 'Confirmar Distribución'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Edit Guest Modal */}
            {showEditGuestModal && selectedGuest && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-6 animate-scale-in max-h-[90vh] overflow-y-auto">
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 gradient-text">Gestionar Invitado</h3>
                            <div className="text-sm text-slate-600 mt-1">
                                {selectedGuest.contact.nombres} {selectedGuest.contact.primerApellido}
                            </div>
                            {selectedGuest.qrToken && (
                                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                                    <div className="text-xs font-bold uppercase tracking-wide text-slate-400">Liga personal</div>
                                    <div className="text-sm text-slate-600 break-all">{buildInvitationUrl(selectedGuest)}</div>
                                    <div className="flex gap-2 flex-wrap">
                                        <a
                                            href={buildInvitationUrl(selectedGuest)}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            <LinkIcon size={15} />
                                            Abrir invitación
                                        </a>
                                        <button
                                            type="button"
                                            onClick={() => copyInvitationUrl(selectedGuest)}
                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            <Copy size={15} />
                                            Copiar liga
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => resendInvitation(selectedGuest)}
                                            disabled={resendingInvitationId === selectedGuest.id}
                                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                        >
                                            <Send size={15} />
                                            {resendingInvitationId === selectedGuest.id ? 'Reenviando...' : 'Reenviar correo'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="space-y-4">
                            <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                                <input
                                    type="checkbox"
                                    checked={editFormData.contacted}
                                    onChange={e => setEditFormData({ ...editFormData, contacted: e.target.checked })}
                                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                                />
                                <div>
                                    <span className="font-medium text-slate-700 block">¿Ya fue contactado?</span>
                                    <span className="text-xs text-slate-500">Marca esta casilla si ya realizaste una gestión</span>
                                </div>
                            </label>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Estado</label>
                                    <select
                                        value={editFormData.status}
                                        onChange={e => setEditFormData({ ...editFormData, status: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    >
                                        <option value="PENDING">Pendiente</option>
                                        <option value="CONFIRMED">Confirmado</option>
                                        <option value="DECLINED">No asistirá</option>
                                        <option value="NO_RESPONSE">Sin respuesta</option>
                                        <option value="CALLBACK">Llamar después</option>
                                        <option value="ATTENDED">Asistió</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Medio de Gestión</label>
                                    <select
                                        value={editFormData.confirmationMethod}
                                        onChange={e => setEditFormData({ ...editFormData, confirmationMethod: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    >
                                        <option value="">Seleccionar...</option>
                                        <option value="PHONE">Llamada</option>
                                        <option value="LINK">Liga de correo</option>
                                        <option value="WHATSAPP">WhatsApp</option>
                                        <option value="MANUAL">Manual</option>
                                        <option value="QR">QR</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Notas / Comentarios visibles</label>
                                <textarea
                                    value={editFormData.notes}
                                    onChange={e => setEditFormData({ ...editFormData, notes: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none"
                                    placeholder="Ej: Se confirmó por llamada y pidió llegar 15 minutos antes."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Registrar movimiento en historial</label>
                                <textarea
                                    value={editFormData.comment}
                                    onChange={e => setEditFormData({ ...editFormData, comment: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none h-20 resize-none"
                                    placeholder="Ej: Contestó asistente, pidió devolver llamada mañana."
                                />
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <h4 className="text-sm font-bold text-slate-700 mb-3">Historial de gestiones</h4>
                            <div className="space-y-3 max-h-64 overflow-y-auto">
                                {(selectedGuest.history || []).length === 0 ? (
                                    <div className="text-sm text-slate-400">Aún no hay historial registrado.</div>
                                ) : (
                                    (selectedGuest.history || []).map((entry) => (
                                        <div key={entry.id} className="rounded-lg border border-slate-200 bg-white p-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-xs font-bold text-blue-700">{entry.action}</span>
                                                <span className="text-xs text-slate-400">{new Date(entry.createdAt).toLocaleString()}</span>
                                            </div>
                                            <div className="text-xs text-slate-500 mt-1">
                                                Medio: {entry.method || 'N/D'}
                                            </div>
                                            {entry.comment && (
                                                <div className="text-sm text-slate-600 mt-2">{entry.comment}</div>
                                            )}
                                            {entry.createdByUser && (
                                                <div className="text-xs text-slate-400 mt-2">
                                                    Por: {entry.createdByUser.name}
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setShowEditGuestModal(false)}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleUpdateGuest}
                                disabled={processing}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm font-medium"
                            >
                                {processing ? 'Guardando...' : 'Guardar Cambios'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showScannerModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4 animate-scale-in">
                        <h3 className="text-lg font-bold text-slate-800 gradient-text">Users habilitados para escanear</h3>
                        <p className="text-sm text-slate-500">Solo estos users podrán abrir el lector QR de este evento.</p>

                        <div className="max-h-72 overflow-y-auto border rounded-lg p-2 space-y-2">
                            {users.map((user: any) => {
                                const checked = scannerUserIds.includes(user.id);
                                return (
                                    <label key={user.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${checked ? 'bg-emerald-50 border-emerald-300' : 'bg-white border-slate-200'}`}>
                                        <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => toggleScannerUser(user.id)}
                                            className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                        />
                                        <div>
                                            <div className="font-medium text-slate-800">{user.name}</div>
                                            <div className="text-xs text-slate-500">{user.email}</div>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setShowScannerModal(false)}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={saveScannerUsers}
                                disabled={savingScanners}
                                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 text-sm font-medium"
                            >
                                {savingScanners ? 'Guardando...' : 'Guardar escaneadores'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
