import { FileSpreadsheet } from 'lucide-react';

const mainColumns = [
    'NOMBRE(S)',
    'PRIMER APELLIDO',
    'CARGO',
    'ORGANISMO ó INSTITUCIÓN',
    'CORREO ELECTRÓNICO'
];

const extraColumns = [
    'EMAIL 2, EMAIL 3',
    'CELULAR/OFICINA PARTICULAR, CELULAR 2',
    'WHATSAPP',
    'TEL OFICINA, TEL OFICINA 2',
    'CUMPLEAÑOS, Asistente, Correo Asistente, MUNICIPIO, ESTADO, PERIODO'
];

export default function ImportTemplateGuide() {
    return (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 space-y-3">
            <div className="flex items-start gap-3">
                <div className="bg-amber-100 p-2 rounded-lg text-amber-700">
                    <FileSpreadsheet size={18} />
                </div>
                <div>
                    <p className="text-sm font-bold text-slate-800">Columnas recomendadas para la importación</p>
                    <p className="text-xs text-slate-600 mt-1">Usa el correo principal en `CORREO ELECTRÓNICO`. Los adicionales van en columnas extra.</p>
                </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">Obligatorias o clave</p>
                    <div className="flex flex-wrap gap-2">
                        {mainColumns.map((column) => (
                            <span key={column} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 border border-amber-200">{column}</span>
                        ))}
                    </div>
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">Para múltiples medios de contacto</p>
                    <div className="flex flex-wrap gap-2">
                        {extraColumns.map((column) => (
                            <span key={column} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-700 border border-amber-200">{column}</span>
                        ))}
                    </div>
                </div>
            </div>

            <p className="text-xs text-slate-600">Si el correo principal ya existe, el sistema reutiliza ese contacto y ahora también le suma correos y teléfonos nuevos del archivo en lugar de duplicarlo.</p>
        </div>
    );
}
