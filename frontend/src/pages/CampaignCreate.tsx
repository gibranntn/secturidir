import { useState, useEffect } from 'react';
import { request, BASE_URL } from '../api/client';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Users, Check, FileText, Paperclip, Search } from 'lucide-react';


interface List {
    id: number;
    name: string;
    category: string;
    _count: {
        members: number;
    };
}

interface Contact {
    id: number;
    nombres: string;
    primerApellido: string;
    email: string;
    photoUrl?: string;
}

export default function CampaignCreate() {
    const navigate = useNavigate();
    const [lists, setLists] = useState<List[]>([]);
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Form State
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [selectedLists, setSelectedLists] = useState<number[]>([]);
    const [selectedContacts, setSelectedContacts] = useState<number[]>([]);
    const [attachment, setAttachment] = useState<File | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [eventDate, setEventDate] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [listsData, contactsData] = await Promise.all([
                    request<any>('/lists?limit=50'),
                    request<any>('/contacts')
                ]);
                setLists(listsData.lists);
                setContacts(contactsData.contacts || contactsData);
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const toggleList = (id: number) => {
        if (selectedLists.includes(id)) {
            setSelectedLists(selectedLists.filter(l => l !== id));
        } else {
            setSelectedLists([...selectedLists, id]);
        }
    };

    const toggleContact = (id: number) => {
        if (selectedContacts.includes(id)) {
            setSelectedContacts(selectedContacts.filter(c => c !== id));
        } else {
            setSelectedContacts([...selectedContacts, id]);
        }
    };

    // ... (existing code)

    const handleSubmit = async (e: React.FormEvent, submitStatus: 'DRAFT' | 'PENDING_APPROVAL') => {
        e.preventDefault();
        if (!subject || !body || (selectedLists.length === 0 && selectedContacts.length === 0)) {
            alert('Por favor completa todos los campos y selecciona al menos una lista o contacto.');
            return;
        }


        setSubmitting(true);
        try {
            const formData = new FormData();
            formData.append('subject', subject);
            formData.append('body', body);
            formData.append('listIds', JSON.stringify(selectedLists));
            formData.append('contactIds', JSON.stringify(selectedContacts));
            formData.append('status', submitStatus);
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            formData.append('creatorId', user.id || '1'); // Fallback to 1 if not found

            if (eventDate) {
                formData.append('eventDate', new Date(eventDate).toISOString());
            }

            if (attachment) {
                formData.append('attachment', attachment);
            }

            await request('/campaigns', {
                method: 'POST',
                body: formData,
            });
            navigate('/campaigns');
        } catch (error) {
            console.error('Error creating campaign:', error);
            alert('Error al crear el pre-evento');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/campaigns')}
                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors"
                >
                    <ArrowLeft size={24} />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Nuevo Pre-evento</h1>
                    <p className="text-slate-500">Define la solicitud, destinatarios y propuesta del evento</p>
                </div>
            </div>

            <form className="space-y-6">
                {/* Content Section */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
                    <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <FileText size={20} className="text-blue-600" />
                        Contenido del Mensaje
                    </h2>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Asunto / Nombre del Pre-evento</label>
                        <input
                            type="text"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            className="w-full box-border px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            placeholder="Ej: Pre-evento para Encuentro Anual de Turismo"
                            required
                        />
                    </div>

                    {/* Event Date — Optional */}
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                            Fecha del Evento <span className="text-slate-400 font-normal">(opcional)</span>
                        </label>
                        <input
                            type="datetime-local"
                            value={eventDate}
                            onChange={(e) => setEventDate(e.target.value)}
                            className="w-full md:w-1/2 box-border px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <p className="text-xs text-slate-400 mt-1">
                            Si colocas una fecha, al aprobarse este pre-evento se creará automáticamente un <strong>Evento</strong>.
                        </p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Cuerpo del Mensaje</label>
                        <textarea
                            value={body}
                            onChange={(e) => setBody(e.target.value)}
                            rows={10}
                            className="w-full box-border px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none font-sans"
                            placeholder="Escribe aquí la propuesta o mensaje base del pre-evento..."
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Adjuntar Archivo (Opcional)</label>
                        <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors relative">
                            <input
                                type="file"
                                onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            <div className="flex flex-col items-center gap-2 text-slate-500">
                                {attachment ? (
                                    <>
                                        <FileText size={32} className="text-blue-600" />
                                        <span className="text-sm font-medium text-slate-800">{attachment.name}</span>
                                        <span className="text-xs text-blue-600">Clic para cambiar</span>
                                    </>
                                ) : (
                                    <>
                                        <Paperclip size={32} />
                                        <span className="text-sm">Arrastra un archivo PDF o imagen aquí</span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Recipients Section */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
                    <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Users size={20} className="text-blue-600" />
                        Destinatarios
                    </h2>
                    <p className="text-sm text-slate-500">Selecciona las listas a las que deseas enviar este mensaje.</p>

                    {loading ? (
                        <div className="text-center py-8 text-slate-500">Cargando listas...</div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {lists.map(list => (
                                <div
                                    key={list.id}
                                    onClick={() => toggleList(list.id)}
                                    className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between group ${selectedLists.includes(list.id)
                                        ? 'bg-blue-50 border-blue-200 ring-1 ring-blue-500'
                                        : 'bg-slate-50 border-slate-200 hover:border-blue-300'
                                        }`}
                                >
                                    <div>
                                        <h3 className={`font-medium ${selectedLists.includes(list.id) ? 'text-blue-700' : 'text-slate-700'}`}>
                                            {list.name}
                                        </h3>
                                        <p className="text-xs text-slate-500">{list.category} • {list._count.members} miembros</p>
                                    </div>
                                    <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${selectedLists.includes(list.id)
                                        ? 'bg-blue-600 border-blue-600 text-white'
                                        : 'border-slate-300 bg-white group-hover:border-blue-400'
                                        }`}>
                                        {selectedLists.includes(list.id) && <Check size={14} />}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Individual Contacts Section */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
                    <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                        <Users size={20} className="text-blue-600" />
                        Contactos Individuales
                    </h2>
                    <p className="text-sm text-slate-500">Selecciona contactos específicos (opcional).</p>

                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Buscar contacto..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                        />
                    </div>

                    <div className="max-h-60 overflow-y-auto border rounded-lg p-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {contacts
                            .filter(c =>
                                c.nombres.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                c.primerApellido.toLowerCase().includes(searchTerm.toLowerCase()) ||
                                c.email.toLowerCase().includes(searchTerm.toLowerCase())
                            )
                            .map(contact => (
                                <div
                                    key={contact.id}
                                    onClick={() => toggleContact(contact.id)}
                                    className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center gap-3 ${selectedContacts.includes(contact.id)
                                        ? 'bg-blue-50 border-blue-200 ring-1 ring-blue-500'
                                        : 'bg-white border-slate-100 hover:border-blue-300'
                                        }`}
                                >
                                    <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                                        {contact.photoUrl ? (
                                            <img src={`${BASE_URL}${contact.photoUrl}`} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-xs font-bold text-slate-500">
                                                {contact.nombres[0]}{contact.primerApellido[0]}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-slate-800 truncate">
                                            {contact.nombres} {contact.primerApellido}
                                        </p>
                                        <p className="text-xs text-slate-500 truncate">{contact.email}</p>
                                    </div>
                                    {selectedContacts.includes(contact.id) && <Check size={16} className="text-blue-600" />}
                                </div>
                            ))}
                    </div>
                </div>

                <div className="flex justify-end gap-3 flex-wrap">
                    <button
                        type="button"
                        onClick={() => navigate('/campaigns')}
                        className="px-6 py-3 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors font-medium"
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={(e) => handleSubmit(e as any, 'DRAFT')}
                        className="px-6 py-3 bg-slate-600 hover:bg-slate-700 text-white rounded-xl transition-colors font-bold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Save size={20} />
                        {submitting ? 'Guardando...' : 'Guardar Borrador'}
                    </button>
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={(e) => handleSubmit(e as any, 'PENDING_APPROVAL')}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-colors font-bold shadow-lg shadow-blue-600/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Check size={20} />
                        {submitting ? 'Enviando...' : 'Enviar a Aprobación'}
                    </button>
                </div>
            </form>
        </div>
    );
}

