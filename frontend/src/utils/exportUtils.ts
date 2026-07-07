import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Export generic uniform data to Excel
 * @param data Array of objects representing the rows
 * @param filename Name of the file (without extension)
 */
export const exportToExcel = (data: any[], filename: string) => {
    if (!data || data.length === 0) {
        alert("No hay datos para exportar.");
        return;
    }
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Datos");
    
    // Generar buffer y forzar descarga manual para mayor fiabilidad
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
    
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.xlsx`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};

/**
 * Export generic uniform data to PDF
 * @param title Title of the document
 * @param headers Array of column names
 * @param data Array of arrays representing the rows
 * @param filename Name of the file (without extension)
 * @param orientation 'portrait' or 'landscape'
 */
export const exportToPDF = (
    title: string,
    headers: string[],
    data: any[][],
    filename: string,
    orientation: 'portrait' | 'landscape' = 'landscape'
) => {
    if (!data || data.length === 0) {
        alert("No hay datos para exportar.");
        return;
    }

    const doc = new jsPDF(orientation);

    // Add Title
    doc.setFontSize(16);
    doc.text(title, 14, 22);

    // Add Date
    doc.setFontSize(10);
    doc.text(`Fecha de exportación: ${new Date().toLocaleDateString()}`, 14, 30);

    // Generate Table
    autoTable(doc, {
        startY: 35,
        head: [headers],
        body: data,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [41, 128, 185], textColor: 255 },
        alternateRowStyles: { fillColor: [245, 245, 245] }
    });

    doc.save(`${filename}.pdf`);
};

/**
 * Export a blank template for contact import with the correct headers
 */
export const exportImportTemplate = () => {
    console.log('--- Generating import template ---');
    try {
        const headers = {
            'foto': '',
            'RUBRO': '',
            'TÍTULO': '',
            'NOMBRE(S)': '',
            'PRIMER APELLIDO': '',
            'SEGUNDO APELLIDO': '',
            'CARGO': '',
            'ORGANISMO ó INSTITUCIÓN': '',
            'CORREO ELECTRÓNICO': '',
            'EMAIL 2': '',
            'EMAIL 3': '',
            'CELULAR/OFICINA PARTICULAR': '',
            'CELULAR 2': '',
            'WHATSAPP': '',
            'TEL OFICINA': '',
            'TEL OFICINA 2': '',
            'CUMPLEAÑOS': '',
            'Asistente': '',
            'Correo Asistente': '',
            'MUNICIPIO': '',
            'ESTADO': '',
            'PERIODO': ''
        };

        const ws = XLSX.utils.json_to_sheet([headers]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Plantilla");
        
        console.log('Writing file as Base64...');
        const b64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
        const url = `data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,${b64}`;
        
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', "Plantilla_Importacion_Contactos.xlsx");
        link.setAttribute('target', '_blank'); // Abrir en nueva pestaña si es necesario
        
        document.body.appendChild(link);
        link.click();
        
        // Timeout para asegurar que el navegador procese el click
        setTimeout(() => {
            document.body.removeChild(link);
        }, 100);
        
        console.log('--- Template generation finished (Base64) ---');
    } catch (err) {
        console.error('Error in exportImportTemplate implementation:', err);
        throw err;
    }
};

/**
 * Fallback to CSV if Excel download fails
 */
export const exportImportTemplateCSV = () => {
    console.log('--- Generating CSV fallback template ---');
    try {
        const headers = "foto,RUBRO,TÍTULO,NOMBRE(S),PRIMER APELLIDO,SEGUNDO APELLIDO,CARGO,ORGANISMO ó INSTITUCIÓN,CORREO ELECTRÓNICO,EMAIL 2,EMAIL 3,CELULAR/OFICINA PARTICULAR,CELULAR 2,WHATSAPP,TEL OFICINA,TEL OFICINA 2,CUMPLEAÑOS,Asistente,Correo Asistente,MUNICIPIO,ESTADO,PERIODO";
        const blob = new Blob([headers], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', "Plantilla_Importacion_Contactos.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        console.log('--- CSV Template generation finished ---');
    } catch (err) {
        console.error('Error in exportImportTemplateCSV:', err);
        alert('Error al generar el CSV de emergencia.');
    }
};
