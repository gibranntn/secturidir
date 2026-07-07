import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { request } from '../api/client';
import { ArrowLeft, Users, UserPlus, Share2, Clock, CheckCircle, Filter } from 'lucide-react';

interface Event {
    id: number;
    name: string;
    date: string;
    guests: Guest[];
}

interface Guest {
    id: number;
    status: string;
    notes?: string;
    contacted: boolean;
    confirmationMethod?: string;
    contact: {
        nombres: string;
        primerApellido: string;
        email: string;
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

interface CurrentUser {
    id: number;
    name: string;
    role: string;
}

export default function EventDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [event, setEvent] = useState<Event | null>(null);
    const [loading, setLoading] = useState(true);
    const [lists, setLists] = useState<List[]>([]);
    const [users, setUsers] = useState<{ id: number }[]>([]);
    const [selectedLists, setSelectedLists] = useState<number[]>([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [showDistributeModal, setShowDistributeModal] = useState(false);
    const [processing, setProcessing] = useState(false);

    // New State for Filtering and User Context
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
    const [myGuestsOnly, setMyGuestsOnly] = useState(false);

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
        // Fetch lists for the modal
        request<{ lists: List[] }>('/lists')
            .then(data => setLists(data.lists))
            .catch(err => console.error('Error loading lists:', err));

        // Fetch users for distribution
        request<{ id: number }[]>('/users')
            .then(data => {
                setUsers(data);
            })
            .catch(err => {
                console.error('Error loading users:', err);
            });
    }, [id]);

    const handleAddGuests = async () => {
        if (selectedLists.length === 0) return;
        setProcessing(true);
        try {
            await request(`/events/${id}/guests`, {
                method: 'POST',
                body: JSON.stringify({ listIds: selectedLists })
            });
            await fetchEvent();
            setShowAddModal(false);
            setSelectedLists([]);
        } catch (error) {
            alert('Error al agregar invitados');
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
        } catch (error) {
            alert('Error al distribuir invitados');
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
        confirmationMethod: ''
    });

    const handleEditGuest = (guest: Guest) => {
        setSelectedGuest(guest);
        setEditFormData({
            status: guest.status,
            notes: guest.notes || '',
            contacted: guest.contacted,
            confirmationMethod: guest.confirmationMethod || ''
        });
        setShowEditGuestModal(true);
    };

    const handleUpdateGuest = async () => {
        if (!selectedGuest) return;
        setProcessing(true);
        try {
            await request(`/events/${id}/guests/${selectedGuest.id}`, {
                method: 'PUT',
                body: JSON.stringify(editFormData)
            });
            await fetchEvent();
            setShowEditGuestModal(false);
        } catch (error) {
            console.error(error);
            alert('Error al actualizar invitado');
        } finally {
            setProcessing(false);
        }
    };

    if (loading) return <div className="p-12 text-center text-slate-500">Cargando evento...</div>;
    if (!event) return <div className="p-12 text-center text-red-500">Evento no encontrado</div>;

    const filteredGuests = myGuestsOnly && currentUser
        ? event.guests.filter(g => g.assignedUser?.id === currentUser.id)
        : event.guests;

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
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
                </div>
            </div>

            {/* Filter Bar */}
            <div className="card-3d p-3 bg-white flex items-center gap-2 justify-between">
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
                <div className="text-sm font-medium text-slate-600">
                    <span className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full border border-blue-100">
                        {filteredGuests.length} de {event.guests.length} invitados
                    </span>
                </div>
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
                                            {guest.contact.nombres} {guest.contact.primerApellido}
                                            {guest.notes && (
                                                <div className="text-xs text-slate-500 mt-1 italic max-w-xs truncate">
                                                    Nota: {guest.notes}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            {guest.contact.email}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${guest.status === 'CONFIRMED' ? 'bg-green-100 text-green-800' :
                                                guest.status === 'DECLINED' ? 'bg-red-100 text-red-800' :
                                                    'bg-yellow-100 text-yellow-800'
                                                }`}>
                                                {guest.status === 'CONFIRMED' ? 'Confirmado' : guest.status === 'DECLINED' ? 'Rechazado' : 'Pendiente'}
                                            </span>
                                            {guest.confirmationMethod && (
                                                <div className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                                                    confirmado por {guest.confirmationMethod}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            {guest.contacted ? (
                                                <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
                                                    <CheckCircle size={14} />
                                                    Ya contactado
                                                </span>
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
                        <p className="text-sm text-slate-500">Selecciona las listas para importar contactos.</p>

                        <div className="max-h-60 overflow-y-auto border rounded-lg p-2 space-y-1">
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

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setShowAddModal(false)}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleAddGuests}
                                disabled={processing || selectedLists.length === 0}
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
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-6 animate-scale-in">
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 gradient-text">Gestionar Invitado</h3>
                            <div className="text-sm text-slate-600 mt-1">
                                {selectedGuest.contact.nombres} {selectedGuest.contact.primerApellido}
                            </div>
                        </div>

                        <div className="space-y-4">
                            {/* Contacted Toggle */}
                            <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                                <input
                                    type="checkbox"
                                    checked={editFormData.contacted}
                                    onChange={e => setEditFormData({ ...editFormData, contacted: e.target.checked })}
                                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                                />
                                <div>
                                    <span className="font-medium text-slate-700 block">¿Ya fue contactado?</span>
                                    <span className="text-xs text-slate-500">Marca esta casilla si ya realizaste la llamada</span>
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
                                        <option value="DECLINED">Rechazado</option>
                                    </select>
                                </div>

                                <div className={editFormData.status !== 'CONFIRMED' ? 'opacity-50 pointer-events-none' : ''}>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Medio de Confirmación</label>
                                    <select
                                        value={editFormData.confirmationMethod}
                                        onChange={e => setEditFormData({ ...editFormData, confirmationMethod: e.target.value })}
                                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    >
                                        <option value="">Seleccionar...</option>
                                        <option value="Llamada">Llamada</option>
                                        <option value="Correo">Correo</option>
                                        <option value="WhatsApp">WhatsApp</option>
                                        <option value="Otro">Otro</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Notas / Comentarios</label>
                                <textarea
                                    value={editFormData.notes}
                                    onChange={e => setEditFormData({ ...editFormData, notes: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none"
                                    placeholder="Ej: Llamar la próxima semana..."
                                />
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
        </div>
    );
}
