import { Settings2 } from 'lucide-react';
import { IMPORT_COLUMN_FIELDS } from '../utils/importTemplateValidation';
import type { ImportColumnMapping } from '../utils/importTemplateValidation';

type Props = {
    detectedColumns: string[];
    mapping: ImportColumnMapping;
    onChange: (mapping: ImportColumnMapping) => void;
    remainingMissing: string[];
};

export default function ImportColumnMapper({ detectedColumns, mapping, onChange, remainingMissing }: Props) {
    if (!detectedColumns.length) {
        return null;
    }

    return (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-4">
            <div className="flex items-start gap-3">
                <div className="bg-slate-200 p-2 rounded-lg text-slate-700">
                    <Settings2 size={18} />
                </div>
                <div>
                    <p className="text-sm font-bold text-slate-800">Mapeo manual de columnas</p>
                    <p className="text-xs text-slate-600 mt-1">Si tu archivo usa nombres distintos, aqui puedes decirle al sistema que columna corresponde a cada dato.</p>
                </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
                {IMPORT_COLUMN_FIELDS.map((field) => (
                    <label key={field.key} className="space-y-1">
                        <span className="text-xs font-semibold text-slate-700">{field.label}{field.required ? ' *' : ''}</span>
                        <select
                            value={mapping[field.key] || ''}
                            onChange={(event) => onChange({ ...mapping, [field.key]: event.target.value || undefined })}
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
                        >
                            <option value="">Detectar automaticamente</option>
                            {detectedColumns.map((column) => (
                                <option key={`${field.key}-${column}`} value={column}>{column}</option>
                            ))}
                        </select>
                    </label>
                ))}
            </div>

            {remainingMissing.length > 0 ? (
                <p className="text-xs text-red-600">Aun faltan por resolver: {remainingMissing.join(', ')}.</p>
            ) : (
                <p className="text-xs text-emerald-700">Con el mapeo actual ya estan cubiertas las columnas obligatorias.</p>
            )}
        </div>
    );
}
