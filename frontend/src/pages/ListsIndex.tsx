import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api/client';
import { Search, Plus, Users, CheckCircle, FileText, FileSpreadsheet, AlertTriangle, MoreVertical } from 'lucide-react';
import { exportToExcel, exportToPDF } from '../utils/exportUtils';
import { motion, AnimatePresence } from 'framer-motion';
import DeleteModal from '../components/DeleteModal';

interface List {
    id: number;
    name: string;
    category: string;
    hierarchy: number;
    nextUpdateDue: string;
    healthStats: {
        green: number;
        yellow: number;
        red: number;
    };
    _count: {
        members: number;
    };
}

export default function ListsIndex() {
    const navigate = useNavigate();
    const [lists, setLists] = useState<List[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showCreateModal, setShowCreateModal] = useState(false);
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
    const canCreateLists = hasPermission('MANAGE_LISTS');
    const canDeleteLists = hasPermission('DELETE_LISTS');

    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<{ id: number; name: string } | null>(null);

    const [newListName, setNewListName] = useState('');
    const [newListCategory, setNewListCategory] = useState('');

    const fetchLists = async () => {
        setLoading(true);
        try {
            const data = await request<any>(`/lists?limit=50&search=${search}`);
            setLists(data.lists);
        } catch (error) {
            console.error('Error fetching lists:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLists();
    }, [search]);

    const handleCreateList = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await request('/lists', {
                method: 'POST',
                body: JSON.stringify({
                    name: newListName,
                    category: newListCategory,
                    hierarchy: 99
                })
            });
            setShowCreateModal(false);
            setNewListName('');
            setNewListCategory('');
            fetchLists();
        } catch (error) {
            console.error('Error creating list:', error);
        }
    };

    const handleDeleteClick = (e: React.MouseEvent, list: List) => {
        e.preventDefault();
        e.stopPropagation();
        setItemToDelete({ id: list.id, name: list.name });
        setDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;
        try {
            await request(`/lists/${itemToDelete.id}`, { method: 'DELETE' });
            fetchLists();
        } catch (error) {
            alert('Error al eliminar la lista');
        }
    };

    const getListHealthColor = (stats: List['healthStats']) => {
        if (stats.red > 0) return 'text-red-600 bg-red-50 border-red-200';
        if (stats.yellow > 0) return 'text-amber-600 bg-amber-50 border-amber-200';
        return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    };

    const getListHealthLabel = (stats: List['healthStats']) => {
        if (stats.red > 0) return `${stats.red} vencidos`;
        if (stats.yellow > 0) return `${stats.yellow} por vencer`;
        return 'Al día';
    };

    const handleExportExcel = () => {
        const data = lists.map(l => ({
            Nombre: l.name,
            Miembros: l._count.members,
            Categoría: l.category || '-',
            Próxima_Validación: new Date(l.nextUpdateDue).toLocaleDateString()
        }));
        exportToExcel(data, `Directorios_${new Date().toISOString().split('T')[0]}`);
    };

    const handleExportPDF = () => {
        const headers = ['Nombre del Directorio', 'Miembros', 'Categoría', 'Próxima Validación'];
        const data = lists.map(l => [
            l.name,
            l._count.members,
            l.category || '-',
            new Date(l.nextUpdateDue).toLocaleDateString()
        ]);
        exportToPDF('Directorio de Listas', headers, data, `Directorios_${new Date().toISOString().split('T')[0]}`);
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <DeleteModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="¿Eliminar Lista?"
                message="Esta acción no se puede deshacer. Se eliminará la lista y sus relaciones."
                itemName={itemToDelete?.name}
            />

            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Listas de Contactos</h1>
                    <p className="text-slate-500 mt-1">Organiza tus contactos en grupos segmentados</p>
                </div>
                <div className="flex gap-3">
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
                    {canCreateLists && (
                        <button
                            onClick={() => setShowCreateModal(true)}
                            className="btn-3d flex items-center gap-2"
                        >
                            <Plus size={20} />
                            Nueva Lista
                        </button>
                    )}
                </div>
            </div>

            <div className="card-3d p-5 bg-white">
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-blue-500" size={20} />
                    <input
                        type="text"
                        placeholder="Buscar listas..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full box-border pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-0 focus:border-blue-500 focus:bg-white outline-none transition-all font-medium text-slate-700 hover:border-slate-200"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full text-center py-12 text-slate-500 animate-pulse">Cargando listas...</div>
                ) : lists.length === 0 ? (
                    <div className="col-span-full text-center py-16 text-slate-500 bg-white rounded-2xl border-2 border-dashed border-slate-200">
                        <div className="mb-4 bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto">
                            <Users size={32} className="text-slate-300" />
                        </div>
                        <p className="font-medium">No hay listas creadas aún.</p>
                        {canCreateLists && <button onClick={() => setShowCreateModal(true)} className="text-blue-600 font-bold mt-2 hover:underline">Crear la primera lista</button>}
                    </div>
                ) : (
                    lists.map((list) => (
                        <motion.div
                            key={list.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="card-3d bg-white p-6 relative group cursor-default"
                        >
                            <div className="flex justify-between items-start mb-5">
                                <div className={`px-3 py-1.5 rounded-full text-xs font-bold border ${getListHealthColor(list.healthStats)} flex items-center gap-1.5 shadow-sm transition-all hover:shadow-md`}>
                                    {list.healthStats.red > 0 || list.healthStats.yellow > 0 ? <AlertTriangle size={14} /> : <CheckCircle size={14} />}
                                    {getListHealthLabel(list.healthStats)}
                                </div>
                                <button className="text-slate-300 hover:text-slate-600 transition-all hover-scale">
                                    <MoreVertical size={20} />
                                </button>
                            </div>

                            <h3 className="text-xl font-bold text-slate-800 mb-1 group-hover:text-blue-600 transition-colors">{list.name}</h3>
                            <p className="text-sm text-slate-500 font-medium mb-6 bg-gradient-to-r from-slate-50 to-blue-50 inline-block px-2.5 py-1 rounded-md border border-slate-100">{list.category}</p>

                            <div className="flex items-center gap-4 pt-5 border-t border-slate-100">
                                <div className="flex items-center gap-2 text-slate-600">
                                    <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
                                        <Users size={18} />
                                    </div>
                                    <span className="text-sm font-bold">{list._count.members} Miembros</span>
                                </div>
                            </div>

                            <div className="absolute inset-0 bg-white/80 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center backdrop-blur-[2px] rounded-2xl gap-3 z-10">
                                <button
                                    onClick={() => navigate(`/lists/${list.id}`)}
                                    className="btn-3d"
                                    style={{ padding: '10px 20px', fontSize: '0.9rem' }}
                                >
                                    Ver Detalles
                                </button>
                                {canDeleteLists && (
                                    <button
                                        onClick={(e) => handleDeleteClick(e, list)}
                                        className="btn-3d danger"
                                        style={{ padding: '10px 20px', fontSize: '0.9rem' }}
                                    >
                                        Eliminar
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    ))
                )}
            </div>

            <AnimatePresence>
                {showCreateModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowCreateModal(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
                        <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} className="bg-white rounded-2xl shadow-2xl w-full max-w-md relative z-10 p-6">
                            <h2 className="text-xl font-bold text-slate-800 mb-4">Nueva Lista</h2>
                            <form onSubmit={handleCreateList} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Nombre de la Lista</label>
                                    <input type="text" value={newListName} onChange={(e) => setNewListName(e.target.value)} required className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
                                    <input type="text" value={newListCategory} onChange={(e) => setNewListCategory(e.target.value)} className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                                </div>
                                <div className="flex justify-end gap-3 pt-4">
                                    <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                                    <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Crear</button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
