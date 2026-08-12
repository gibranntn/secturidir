import { useEffect, useState } from 'react';
import { request } from '../api/client';
import { ArrowLeft, Play, Save, Settings } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type BirthdayAutomationSettings = {
    enabled: boolean;
    hour: number;
    minute: number;
    subject: string;
    message: string;
};

type DashboardReminderAutomationSettings = {
    enabled: boolean;
    hour: number;
    minute: number;
};

type ListHealthRulesSettings = {
    greenUntilDays: number;
    yellowUntilDays: number;
    cycleDays: number;
    reminderYellowInitialDays: number;
    reminderYellowRepeatDays: number;
    reminderPreRedDays: number;
    reminderRedDays: number;
};

export default function AdminSettings() {
    const navigate = useNavigate();
    const [settings, setSettings] = useState<BirthdayAutomationSettings>({
        enabled: false,
        hour: 8,
        minute: 0,
        subject: '🎂 ¡Feliz Cumpleaños!',
        message: `En este día tan especial, queremos enviarte nuestros mejores deseos.
Que este nuevo año de vida esté lleno de éxitos, alegría y momentos inolvidables.`
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [testing, setTesting] = useState(false);
    const [dashboardReminderSettings, setDashboardReminderSettings] = useState<DashboardReminderAutomationSettings>({
        enabled: false,
        hour: 9,
        minute: 0
    });
    const [savingDashboardReminders, setSavingDashboardReminders] = useState(false);
    const [testingDashboardReminders, setTestingDashboardReminders] = useState(false);
    const [birthdayMessage, setBirthdayMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [alertMessage, setAlertMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [healthRules, setHealthRules] = useState<ListHealthRulesSettings>({
        greenUntilDays: 45,
        yellowUntilDays: 75,
        cycleDays: 90,
        reminderYellowInitialDays: 45,
        reminderYellowRepeatDays: 60,
        reminderPreRedDays: 75,
        reminderRedDays: 76
    });
    const [savingHealthRules, setSavingHealthRules] = useState(false);
    const [healthRulesMessage, setHealthRulesMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const timeValue = `${String(settings.hour).padStart(2, '0')}:${String(settings.minute).padStart(2, '0')}`;
    const dashboardReminderTimeValue = `${String(dashboardReminderSettings.hour).padStart(2, '0')}:${String(dashboardReminderSettings.minute).padStart(2, '0')}`;

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const [birthdayData, dashboardReminderData] = await Promise.all([
                    request<BirthdayAutomationSettings>('/system-settings/birthday-automation'),
                    request<DashboardReminderAutomationSettings>('/system-settings/dashboard-reminder-automation')
                ]);
                const listHealthRulesData = await request<ListHealthRulesSettings>('/system-settings/list-health-rules');
                setSettings(birthdayData);
                setDashboardReminderSettings(dashboardReminderData);
                setHealthRules(listHealthRulesData);
            } catch (error) {
                console.error('Error fetching settings:', error);
                setBirthdayMessage({ type: 'error', text: 'No se pudo cargar la configuración.' });
                setAlertMessage({ type: 'error', text: 'No se pudo cargar la configuración.' });
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, []);

    const handleSave = async () => {
        setSaving(true);
        setBirthdayMessage(null);
        try {
            const saved = await request<BirthdayAutomationSettings>('/system-settings/birthday-automation', {
                method: 'PUT',
                body: JSON.stringify(settings)
            });
            setSettings(saved);
            setBirthdayMessage({ type: 'success', text: 'Configuración guardada correctamente.' });
        } catch (error) {
            console.error('Error saving settings:', error);
            setBirthdayMessage({ type: 'error', text: 'No se pudo guardar la configuración.' });
        } finally {
            setSaving(false);
        }
    };

    const handleSaveDashboardReminders = async () => {
        setSavingDashboardReminders(true);
        setAlertMessage(null);
        try {
            const saved = await request<DashboardReminderAutomationSettings>('/system-settings/dashboard-reminder-automation', {
                method: 'PUT',
                body: JSON.stringify(dashboardReminderSettings)
            });
            setDashboardReminderSettings(saved);
            setAlertMessage({ type: 'success', text: 'Configuración de alertas guardada correctamente.' });
        } catch (error) {
            console.error('Error saving dashboard reminder settings:', error);
            setAlertMessage({ type: 'error', text: 'No se pudo guardar la configuración de alertas.' });
        } finally {
            setSavingDashboardReminders(false);
        }
    };

    const handleTimeChange = (value: string) => {
        const [hour, minute] = value.split(':').map(Number);
        setSettings((prev) => ({
            ...prev,
            hour: Number.isInteger(hour) ? hour : prev.hour,
            minute: Number.isInteger(minute) ? minute : prev.minute
        }));
    };

    const handleRunTest = async () => {
        setTesting(true);
        setBirthdayMessage(null);
        try {
            const result = await request<{ total: number; sent: number; failed: number }>('/system-settings/birthday-automation/test', {
                method: 'POST'
            });
            setBirthdayMessage({
                type: 'success',
                text: `Prueba ejecutada. Cumpleaños detectados: ${result.total}. Enviados: ${result.sent}. Fallidos: ${result.failed}.`
            });
        } catch (error) {
            console.error('Error running test:', error);
            setBirthdayMessage({ type: 'error', text: 'No se pudo ejecutar la prueba.' });
        } finally {
            setTesting(false);
        }
    };

    const handleDashboardReminderTimeChange = (value: string) => {
        const [hour, minute] = value.split(':').map(Number);
        setDashboardReminderSettings((prev) => ({
            ...prev,
            hour: Number.isInteger(hour) ? hour : prev.hour,
            minute: Number.isInteger(minute) ? minute : prev.minute
        }));
    };

    const handleRunDashboardReminderTest = async () => {
        setTestingDashboardReminders(true);
        setAlertMessage(null);
        try {
            const result = await request<{
                sentCount: number;
                skippedCount: number;
                errorCount: number;
                totalListsNeedingAttention: number;
            }>('/dashboard/reminders/overdue-lists/test', {
                method: 'POST'
            });
            setAlertMessage({
                type: 'success',
                text: `Prueba de alertas ejecutada. Enviados: ${result.sentCount}. Omitidos: ${result.skippedCount}. Errores: ${result.errorCount}. Listas con atención: ${result.totalListsNeedingAttention}.`
            });
        } catch (error) {
            console.error('Error testing dashboard reminders:', error);
            setAlertMessage({ type: 'error', text: 'No se pudo ejecutar la prueba de alertas.' });
        } finally {
            setTestingDashboardReminders(false);
        }
    };

    const handleSaveHealthRules = async () => {
        setSavingHealthRules(true);
        setHealthRulesMessage(null);
        try {
            const saved = await request<ListHealthRulesSettings>('/system-settings/list-health-rules', {
                method: 'PUT',
                body: JSON.stringify(healthRules)
            });
            setHealthRules(saved);
            setHealthRulesMessage({ type: 'success', text: 'Reglas de salud guardadas correctamente.' });
        } catch (error) {
            console.error('Error saving health rules:', error);
            setHealthRulesMessage({ type: 'error', text: 'No se pudieron guardar las reglas de salud.' });
        } finally {
            setSavingHealthRules(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Cargando configuración...</div>;

    return (
        <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center gap-4">
                <button onClick={() => navigate('/')} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                    <ArrowLeft size={20} className="text-slate-600" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Configuración del Sistema</h1>
                    <p className="text-sm text-slate-500">Controla el envío automático de felicitaciones de cumpleaños.</p>
                </div>
            </div>

            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                        <Settings size={18} />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">Automatización de cumpleaños</h2>
                        <p className="text-sm text-slate-500">Activa o pausa el envío automático y define la hora diaria.</p>
                    </div>
                </div>

                <label className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div>
                        <p className="font-semibold text-slate-800">Activar envío automático</p>
                        <p className="text-sm text-slate-500">Cuando esté activo, el backend revisará cumpleaños y enviará felicitaciones a la hora indicada.</p>
                    </div>
                    <input
                        type="checkbox"
                        checked={settings.enabled}
                        onChange={(e) => setSettings((prev) => ({ ...prev, enabled: e.target.checked }))}
                        className="h-5 w-5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                    />
                </label>

                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Hora de envío</label>
                    <input
                        type="time"
                        value={timeValue}
                        onChange={(e) => handleTimeChange(e.target.value)}
                        className="w-full md:w-64 px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Asunto automático</label>
                        <input
                            type="text"
                            value={settings.subject}
                            onChange={(e) => setSettings((prev) => ({ ...prev, subject: e.target.value }))}
                            className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Mensaje automático</label>
                        <textarea
                            value={settings.message}
                            onChange={(e) => setSettings((prev) => ({ ...prev, message: e.target.value }))}
                            rows={6}
                            className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 outline-none resize-y"
                        />
                    </div>
                </div>

                {birthdayMessage && (
                    <div className={`rounded-xl border p-4 text-sm ${birthdayMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                        {birthdayMessage.text}
                    </div>
                )}

                <div className="flex justify-between gap-3 flex-wrap">
                    <button
                        onClick={handleRunTest}
                        disabled={testing}
                        className="px-4 py-3 rounded-xl bg-rose-100 text-rose-700 font-semibold flex items-center gap-2 disabled:opacity-50"
                    >
                        <Play size={16} />
                        {testing ? 'Ejecutando prueba...' : 'Probar ahora'}
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="px-4 py-3 rounded-xl bg-slate-900 text-white font-semibold flex items-center gap-2 disabled:opacity-50"
                    >
                        <Save size={16} />
                        {saving ? 'Guardando...' : 'Guardar configuración'}
                    </button>
                </div>
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                        <Settings size={18} />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">Automatización de alertas de listas</h2>
                        <p className="text-sm text-slate-500">Activa o pausa el envío automático de recordatorios y escalaciones por etapa.</p>
                    </div>
                </div>

                <label className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50">
                    <div>
                        <p className="font-semibold text-slate-800">Activar alertas automáticas</p>
                        <p className="text-sm text-slate-500">Cuando esté activo, el backend enviará correos de salud de listas a responsables y admins según la etapa detectada.</p>
                    </div>
                    <input
                        type="checkbox"
                        checked={dashboardReminderSettings.enabled}
                        onChange={(e) => setDashboardReminderSettings((prev) => ({ ...prev, enabled: e.target.checked }))}
                        className="h-5 w-5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                    />
                </label>

                <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Hora de envío</label>
                    <input
                        type="time"
                        value={dashboardReminderTimeValue}
                        onChange={(e) => handleDashboardReminderTimeChange(e.target.value)}
                        className="w-full md:w-64 px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none"
                    />
                </div>

                <div className="flex justify-between gap-3 flex-wrap">
                    <button
                        onClick={handleRunDashboardReminderTest}
                        disabled={testingDashboardReminders}
                        className="px-4 py-3 rounded-xl bg-amber-100 text-amber-700 font-semibold flex items-center gap-2 disabled:opacity-50"
                    >
                        <Play size={16} />
                        {testingDashboardReminders ? 'Ejecutando prueba...' : 'Probar alertas ahora'}
                    </button>
                    <button
                        onClick={handleSaveDashboardReminders}
                        disabled={savingDashboardReminders}
                        className="px-4 py-3 rounded-xl bg-slate-900 text-white font-semibold flex items-center gap-2 disabled:opacity-50"
                    >
                        <Save size={16} />
                        {savingDashboardReminders ? 'Guardando...' : 'Guardar alertas'}
                    </button>
                </div>

                {alertMessage && (
                    <div className={`rounded-xl border p-4 text-sm ${alertMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                        {alertMessage.text}
                    </div>
                )}
            </section>

            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                        <Settings size={18} />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-slate-800">Regla de salud trimestral</h2>
                        <p className="text-sm text-slate-500">Define cuándo una lista pasa a verde, amarillo y rojo, y cuándo se activa cada etapa de recordatorio.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Verde hasta (días)</label>
                        <input type="number" min={0} value={healthRules.greenUntilDays} onChange={(e) => setHealthRules((prev) => ({ ...prev, greenUntilDays: Number(e.target.value) }))} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Amarillo hasta (días)</label>
                        <input type="number" min={0} value={healthRules.yellowUntilDays} onChange={(e) => setHealthRules((prev) => ({ ...prev, yellowUntilDays: Number(e.target.value) }))} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Ciclo formal (días)</label>
                        <input type="number" min={1} value={healthRules.cycleDays} onChange={(e) => setHealthRules((prev) => ({ ...prev, cycleDays: Number(e.target.value) }))} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Amarillo inicial</label>
                        <input type="number" min={0} value={healthRules.reminderYellowInitialDays} onChange={(e) => setHealthRules((prev) => ({ ...prev, reminderYellowInitialDays: Number(e.target.value) }))} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Amarillo reincidente</label>
                        <input type="number" min={0} value={healthRules.reminderYellowRepeatDays} onChange={(e) => setHealthRules((prev) => ({ ...prev, reminderYellowRepeatDays: Number(e.target.value) }))} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Pre-rojo</label>
                        <input type="number" min={0} value={healthRules.reminderPreRedDays} onChange={(e) => setHealthRules((prev) => ({ ...prev, reminderPreRedDays: Number(e.target.value) }))} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">Rojo</label>
                        <input type="number" min={0} value={healthRules.reminderRedDays} onChange={(e) => setHealthRules((prev) => ({ ...prev, reminderRedDays: Number(e.target.value) }))} className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                    </div>
                </div>

                {healthRulesMessage && (
                    <div className={`rounded-xl border p-4 text-sm ${healthRulesMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700'}`}>
                        {healthRulesMessage.text}
                    </div>
                )}

                <div className="flex justify-end">
                    <button
                        onClick={handleSaveHealthRules}
                        disabled={savingHealthRules}
                        className="px-4 py-3 rounded-xl bg-slate-900 text-white font-semibold flex items-center gap-2 disabled:opacity-50"
                    >
                        <Save size={16} />
                        {savingHealthRules ? 'Guardando...' : 'Guardar regla de salud'}
                    </button>
                </div>
            </section>
        </div>
    );
}
