import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { request, ApiError } from '../api/client';
import { Calendar, Clock, Search, FileText, FileSpreadsheet } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';

interface Event {
    id: number;
    name: string;
    date: string;
    _count?: {
        guests: number;
    };
}

import DeleteModal from '../components/DeleteModal';

export default function EventsIndex() {
    const navigate = useNavigate();
    const [events, setEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [pageMessage, setPageMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    // Delete Modal State
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<{ id: number; name: string } | null>(null);

    const getActionErrorMessage = (error: unknown, fallback: string) => {
        if (error instanceof ApiError && error.status === 403) {
            return error.message;
        }
        if (error instanceof Error && error.message) {
            return error.message;
        }
        return fallback;
    };

    const fetchEvents = async () => {
        try {
            const data = await request<Event[]>('/events');
            setEvents(data);
        } catch (error) {
            console.error('Error fetching events:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvents();
    }, []);

    const handleDeleteClick = (e: React.MouseEvent, event: Event) => {
        e.preventDefault();
        e.stopPropagation();
        setItemToDelete({ id: event.id, name: event.name });
        setDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;
        setPageMessage(null);
        try {
            await request(`/events/${itemToDelete.id}`, { method: 'DELETE' });
            fetchEvents();
            setPageMessage({ type: 'success', text: 'Evento eliminado correctamente.' });
        } catch (error) {
            setPageMessage({ type: 'error', text: getActionErrorMessage(error, 'No se pudo eliminar el evento.') });
        }
    };

    const filteredEvents = events.filter(e =>
        e.name.toUpperCase().includes(search.toUpperCase())
    );

    const handleExportExcel = () => {
        const data = filteredEvents.map(e => ({
            Evento: e.name,
            Fecha: format(new Date(e.date), 'dd MMM yyyy HH:mm', { locale: es }),
            Invitados: e._count?.guests || 0
        }));
        exportToExcel(data, `Eventos_${new Date().toISOString().split('T')[0]}`);
    };

    const handleExportPDF = () => {
        const headers = ['Evento', 'Fecha', 'Invitados'];
        const data = filteredEvents.map(e => [
            e.name,
            format(new Date(e.date), 'dd MMM yyyy HH:mm', { locale: es }),
            (e._count?.guests || 0).toString()
        ]);
        exportToPDF('Registro de Eventos', headers, data, `Eventos_${new Date().toISOString().split('T')[0]}`);
    };

    return (
        <div className="space-y-6">
            {pageMessage && (
                <div className={`rounded-2xl border p-4 text-sm ${pageMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-700'}`}>
                    {pageMessage.text}
                </div>
            )}
            <DeleteModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="¿Eliminar Evento?"
                message="Esta acción no se puede deshacer. Se eliminará el evento y su lista de invitados."
                itemName={itemToDelete?.name}
            />
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Eventos</h1>
                    <p className="text-slate-500">Control de eventos y confirmaciones.</p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={handleExportExcel}
                        title="Exportar a Excel"
                        className="bg-white hover:bg-emerald-50 text-emerald-600 border border-slate-200 p-2.5 rounded-xl transition-all shadow-sm"
                    >
                        <FileSpreadsheet size={20} />
                    </button>
                    <button
                        onClick={handleExportPDF}
                        title="Exportar a PDF"
                        className="bg-white hover:bg-red-50 text-red-600 border border-slate-200 p-2.5 rounded-xl transition-all shadow-sm"
                    >
                        <FileText size={20} />
                    </button>
                </div>
            </div>

            {/* Search */}
            <div className="card-3d p-5 bg-white">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-500" size={20} />
                    <input
                        type="text"
                        placeholder="Buscar eventos por nombre..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full box-border pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-0 focus:border-blue-500 focus:bg-white outline-none transition-all font-medium text-slate-700 hover:border-slate-200"
                    />
                </div>
            </div>

            {
                loading ? (
                    <div className="p-12 text-center text-slate-500">Cargando eventos...</div>
                ) : filteredEvents.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                        No se encontraron eventos.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredEvents.map(event => (
                            <div
                                key={event.id}
                                onClick={() => navigate(`/events/${event.id}`)}
                                className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-all cursor-pointer group"
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Calendar size={20} />
                                    </div>
                                    <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-1 rounded-full">
                                        {event._count?.guests || 0} Invitados
                                    </span>
                                </div>
                                <h3 className="font-bold text-slate-800 mb-1">{event.name}</h3>
                                <div className="flex items-center gap-2 text-sm text-slate-500">
                                    <Clock size={14} />
                                    {format(new Date(event.date), 'dd MMM yyyy HH:mm', { locale: es })}
                                </div>
                                <div className="mt-4 flex justify-end">
                                    <button
                                        onClick={(e) => handleDeleteClick(e, event)}
                                        className="text-xs text-red-500 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors"
                                    >
                                        Eliminar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )
            }
        </div >
    );
}
