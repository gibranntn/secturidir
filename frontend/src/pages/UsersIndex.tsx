import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from '../api/client';
import { Plus, Shield, User, ChevronDown, ChevronUp, ListChecks, Check, X } from 'lucide-react';
import DeleteModal from '../components/DeleteModal';

interface UserItem {
    id: number;
    name: string;
    email: string;
    role: string;
    permissions: string | null;
}

interface ListItem {
    id: number;
    name: string;
    category: string;
    healthStats: { green: number; yellow: number; red: number };
    _count: { members: number };
}

export default function UsersIndex() {
    const navigate = useNavigate();
    const [users, setUsers] = useState<UserItem[]>([]);
    const [allLists, setAllLists] = useState<ListItem[]>([]);
    const [loading, setLoading] = useState(true);

    // Expanded user panel
    const [expandedUserId, setExpandedUserId] = useState<number | null>(null);
    const [userListIds, setUserListIds] = useState<number[]>([]);
    const [loadingLists, setLoadingLists] = useState(false);
    const [savingLists, setSavingLists] = useState(false);

    // Delete Modal
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState<{ id: number; name: string } | null>(null);

    const fetchUsers = async () => {
        try {
            const data = await request<UserItem[]>('/users');
            setUsers(data);
        } catch (error) {
            console.error('Error fetching users:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchAllLists = async () => {
        try {
            const data = await request<any>('/lists?limit=100');
            setAllLists(data.lists || []);
        } catch (error) {
            console.error('Error fetching lists:', error);
        }
    };

    useEffect(() => {
        fetchUsers();
        fetchAllLists();
    }, []);

    const handleExpandUser = async (user: UserItem) => {
        if (expandedUserId === user.id) {
            setExpandedUserId(null);
            return;
        }
        setExpandedUserId(user.id);
        setLoadingLists(true);
        try {
            const ids = await request<number[]>(`/users/${user.id}/lists`);
            setUserListIds(ids);
        } catch {
            setUserListIds([]);
        } finally {
            setLoadingLists(false);
        }
    };

    const toggleList = (listId: number) => {
        setUserListIds(prev =>
            prev.includes(listId) ? prev.filter(id => id !== listId) : [...prev, listId]
        );
    };

    const [saveMessage, setSaveMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

    const handleSaveLists = async () => {
        if (!expandedUserId) return;
        setSavingLists(true);
        setSaveMessage(null);
        try {
            await request(`/users/${expandedUserId}/lists`, {
                method: 'PUT',
                body: JSON.stringify({ listIds: userListIds }),
            });
            setSaveMessage({ type: 'ok', text: `${userListIds.length} listas guardadas correctamente.` });
        } catch (e: any) {
            setSaveMessage({ type: 'err', text: e?.message || 'Error al guardar' });
        } finally {
            setSavingLists(false);
        }
    };

    const handleDeleteClick = (e: React.MouseEvent, user: UserItem) => {
        e.preventDefault();
        e.stopPropagation();
        setItemToDelete({ id: user.id, name: user.name });
        setDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;
        try {
            await request(`/users/${itemToDelete.id}`, { method: 'DELETE' });
            if (expandedUserId === itemToDelete.id) setExpandedUserId(null);
            fetchUsers();
        } catch {
            alert('Error al eliminar el usuario');
        }
    };

    const getPermCount = (user: UserItem) => {
        if (user.role === 'ADMIN') return null;
        try {
            const p = typeof user.permissions === 'string'
                ? JSON.parse(user.permissions || '[]')
                : (user.permissions || []);
            return p.length;
        } catch { return 0; }
    };

    return (
        <div className="space-y-6">
            <DeleteModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="¿Eliminar Usuario?"
                message="Esta acción no se puede deshacer. El usuario perderá el acceso al sistema."
                itemName={itemToDelete?.name}
            />

            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 gradient-text">Gestión de Usuarios</h1>
                    <p className="text-slate-500 text-sm">Administra acceso y listas asignadas por usuario.</p>
                </div>
                <button onClick={() => navigate('/users/new')} className="btn-3d btn-3d-primary flex items-center gap-2">
                    <Plus size={18} /> Nuevo Usuario
                </button>
            </div>

            {loading ? (
                <div className="p-12 text-center text-slate-500">Cargando usuarios...</div>
            ) : (
                <div className="space-y-3">
                    {users.map(user => {
                        const isExpanded = expandedUserId === user.id;
                        const permCount = getPermCount(user);

                        return (
                            <div key={user.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                                {/* User row */}
                                <div className="flex items-center gap-4 px-6 py-4">
                                    <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                                        {user.role === 'ADMIN'
                                            ? <Shield size={18} className="text-purple-500" />
                                            : <User size={18} />}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-bold text-slate-800">{user.name}</span>
                                            {user.role === 'ADMIN' ? (
                                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 border border-purple-200">Admin</span>
                                            ) : (
                                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                                    {permCount} permisos
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-sm text-slate-500 truncate">{user.email}</p>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            onClick={() => navigate(`/users/${user.id}/edit`)}
                                            className="text-blue-600 hover:text-blue-800 text-sm font-medium px-3 py-1.5 hover:bg-blue-50 rounded-lg transition-colors"
                                        >
                                            Editar
                                        </button>
                                        <button
                                            onClick={(e) => handleDeleteClick(e, user)}
                                            className="text-red-500 hover:text-red-700 text-sm font-medium px-3 py-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                        >
                                            Eliminar
                                        </button>
                                        {user.role === 'STANDARD' && (
                                            <button
                                                onClick={() => handleExpandUser(user)}
                                                className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg border transition-colors ${isExpanded
                                                    ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                                    }`}
                                            >
                                                <ListChecks size={15} />
                                                Listas
                                                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                            </button>
                                        )}
                                    </div>
                                </div>

                                {/* List assignment panel */}
                                {isExpanded && (
                                    <div className="border-t border-slate-100 bg-slate-50 px-6 py-5">
                                        <div className="flex items-center justify-between mb-4">
                                            <div>
                                                <p className="font-bold text-slate-700 text-sm">Listas asignadas a <span className="text-indigo-600">{user.name}</span></p>
                                                <p className="text-xs text-slate-400 mt-0.5">Solo verá las listas marcadas al iniciar sesión.</p>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => setUserListIds(allLists.map(l => l.id))}
                                                    className="text-xs font-bold px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                                                >
                                                    Todas
                                                </button>
                                                <button
                                                    onClick={() => setUserListIds([])}
                                                    className="text-xs font-bold px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                                                >
                                                    Ninguna
                                                </button>
                                            </div>
                                        </div>

                                        {loadingLists ? (
                                            <p className="text-sm text-slate-400 py-4 text-center">Cargando listas...</p>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mb-4">
                                                {allLists.map(list => {
                                                    const checked = userListIds.includes(list.id);
                                                    return (
                                                        <label
                                                            key={list.id}
                                                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-all ${checked
                                                                ? 'bg-indigo-50 border-indigo-300 shadow-sm'
                                                                : 'bg-white border-slate-200 hover:border-slate-300'
                                                                }`}
                                                        >
                                                            <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${checked ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300'}`}>
                                                                {checked && <Check size={12} className="text-white" strokeWidth={3} />}
                                                            </div>
                                                            <input
                                                                type="checkbox"
                                                                className="hidden"
                                                                checked={checked}
                                                                onChange={() => toggleList(list.id)}
                                                            />
                                                            <div className="min-w-0">
                                                                <p className={`text-sm font-semibold truncate ${checked ? 'text-indigo-800' : 'text-slate-700'}`}>{list.name}</p>
                                                                <p className="text-[11px] text-slate-400 truncate">{list.category} · {list._count?.members ?? (list.healthStats.green + list.healthStats.yellow + list.healthStats.red)} miembros</p>
                                                            </div>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        {saveMessage && (
                                            <div className={`text-sm font-medium px-4 py-2 rounded-xl mb-2 ${saveMessage.type === 'ok' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                                                {saveMessage.text}
                                            </div>
                                        )}
                                        <div className="flex justify-end gap-3 pt-2 border-t border-slate-200">
                                            <button
                                                onClick={() => setExpandedUserId(null)}
                                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors"
                                            >
                                                <X size={15} /> Cancelar
                                            </button>
                                            <button
                                                onClick={handleSaveLists}
                                                disabled={savingLists}
                                                className="flex items-center gap-1.5 px-5 py-2 text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm shadow-indigo-300/30 transition-colors disabled:opacity-50"
                                            >
                                                <Check size={15} />
                                                {savingLists ? 'Guardando...' : `Guardar (${userListIds.length} listas)`}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
