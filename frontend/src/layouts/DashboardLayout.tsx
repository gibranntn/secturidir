import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, Calendar, Mail, LogOut, User, Check, ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { useState } from 'react';

export default function DashboardLayout() {
    const [isSidebarOpen, setSidebarOpen] = useState(true);
    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const hasPermission = (perm: string) => {
        if (user.role === 'ADMIN') return true;
        if (!user.permissions) return false;
        try {
            const perms = typeof user.permissions === 'string' ? JSON.parse(user.permissions) : user.permissions;
            return perms.includes(perm);
        } catch (e) {
            return false;
        }
    };

    return (
        <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-app)' }}>
            {/* Sidebar */}
            <aside style={{
                width: isSidebarOpen ? '260px' : '80px',
                backgroundColor: 'var(--bg-card)',
                borderRight: '1px solid #e2e8f0',
                transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                display: 'flex',
                flexDirection: 'column',
                position: 'fixed',
                height: '100vh',
                zIndex: 20,
                boxShadow: '4px 0 24px rgba(0,0,0,0.02)'
            }}>
                <div style={{
                    padding: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    borderBottom: '1px solid #f1f5f9',
                    height: '80px'
                }}>
                    <div style={{
                        width: '40px',
                        height: '40px',
                        background: 'linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: 'bold',
                        boxShadow: '0 4px 12px -1px rgba(59, 130, 246, 0.4)',
                        transition: 'transform 0.3s ease'
                    }}
                        className="hover-scale"
                    >
                        CRM
                    </div>
                    {isSidebarOpen && (
                        <span style={{
                            fontWeight: '700',
                            fontSize: '1.1rem',
                            color: 'var(--text-main)',
                            letterSpacing: '-0.025em'
                        }}>
                            Turismo
                        </span>
                    )}
                </div>

                <nav style={{ flex: 1, padding: '24px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {hasPermission('VIEW_DASHBOARD') && (
                        <NavItem to="/" icon={<LayoutDashboard size={22} />} label="Dashboard" isOpen={isSidebarOpen} />
                    )}

                    {hasPermission('VIEW_CONTACTS') && (
                        <NavItem to="/contacts" icon={<User size={22} />} label="Contactos" isOpen={isSidebarOpen} />
                    )}

                    {hasPermission('VIEW_LISTS') && (
                        <NavItem to="/lists" icon={<Users size={22} />} label="Listas" isOpen={isSidebarOpen} />
                    )}

                    {hasPermission('VIEW_CAMPAIGNS') && (
                        <NavItem to="/campaigns" icon={<Mail size={22} />} label="Pre-eventos" isOpen={isSidebarOpen} />
                    )}

                    {hasPermission('VIEW_EVENTS') && (
                        <NavItem to="/events" icon={<Calendar size={22} />} label="Eventos" isOpen={isSidebarOpen} />
                    )}

                    {user.role === 'ADMIN' && (
                        <>
                            <div style={{ margin: '16px 0 8px 12px', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', display: isSidebarOpen ? 'block' : 'none' }}>
                                Administración
                            </div>
                            <NavItem to="/admin/approvals" icon={<Check size={22} />} label="Aprobaciones" isOpen={isSidebarOpen} />
                            <NavItem to="/users" icon={<Users size={22} />} label="Usuarios" isOpen={isSidebarOpen} />
                            <NavItem to="/admin/settings" icon={<Settings size={22} />} label="Configuración" isOpen={isSidebarOpen} />
                        </>
                    )}
                </nav>

                <div style={{ padding: '20px', borderTop: '1px solid #f1f5f9' }}>
                    <button onClick={handleLogout} style={{
                        display: 'flex', alignItems: 'center', gap: '12px',
                        color: '#64748b', width: '100%', padding: '12px',
                        borderRadius: '12px', transition: 'all 0.2s',
                        background: 'transparent', border: 'none', cursor: 'pointer',
                        justifyContent: isSidebarOpen ? 'flex-start' : 'center'
                    }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f1f5f9'; e.currentTarget.style.color = '#ef4444'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#64748b'; }}
                    >
                        <LogOut size={22} />
                        {isSidebarOpen && <span style={{ fontWeight: '500' }}>Cerrar Sesión</span>}
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main style={{
                flex: 1,
                marginLeft: isSidebarOpen ? '260px' : '80px',
                transition: 'margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                backgroundColor: 'var(--bg-app)',
                minHeight: '100vh'
            }}>
                <header style={{
                    height: '80px',
                    display: 'flex', alignItems: 'center', padding: '0 32px',
                    backgroundColor: 'rgba(255, 255, 255, 0.85)',
                    backdropFilter: 'blur(12px)',
                    position: 'sticky',
                    top: 0,
                    zIndex: 10,
                    justifyContent: 'space-between',
                    borderBottom: '1px solid rgba(226, 232, 240, 0.6)',
                    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)'
                }}>
                    <button
                        onClick={() => setSidebarOpen(!isSidebarOpen)}
                        style={{
                            color: 'var(--text-muted)',
                            background: 'white',
                            border: '1px solid #e2e8f0',
                            borderRadius: '8px',
                            padding: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}
                    >
                        {isSidebarOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-main)' }}>{user.name || 'Usuario'}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '500' }}>{user.role || 'Standard'}</div>
                        </div>
                        <div style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, #e2e8f0 0%, #cbd5e1 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#64748b',
                            fontWeight: 'bold',
                            fontSize: '1.1rem',
                            border: '2px solid white',
                            boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
                        }}>
                            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                    </div>
                </header>

                <div style={{ padding: '32px', maxWidth: '1600px', margin: '0 auto' }}>
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

function NavItem({ to, icon, label, isOpen }: { to: string, icon: any, label: string, isOpen: boolean }) {
    return (
        <NavLink to={to} style={({ isActive }) => ({
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            padding: '12px 16px',
            borderRadius: '12px',
            color: isActive ? 'white' : 'var(--text-muted)',
            background: isActive ? 'linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)' : 'transparent',
            justifyContent: isOpen ? 'flex-start' : 'center',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            fontWeight: isActive ? '600' : '500',
            transition: 'all 0.2s ease',
            boxShadow: isActive ? '0 4px 12px rgba(59, 130, 246, 0.35)' : 'none',
            transform: isActive ? 'translateX(4px)' : 'none'
        })}
            onMouseEnter={(e) => {
                if (!e.currentTarget.matches('[aria-current="page"]')) {
                    e.currentTarget.style.backgroundColor = '#f1f5f9';
                    e.currentTarget.style.transform = 'translateX(4px)';
                }
            }}
            onMouseLeave={(e) => {
                if (!e.currentTarget.matches('[aria-current="page"]')) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.transform = 'none';
                }
            }}
        >
            {icon}
            {isOpen && <span>{label}</span>}
        </NavLink>
    );
}
