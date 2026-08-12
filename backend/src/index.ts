import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import campaignRoutes from './routes/campaignRoutes';
import eventRoutes from './routes/eventRoutes';
import authRoutes from './routes/authRoutes';
import contactRoutes from './routes/contactRoutes';
import listRoutes from './routes/listRoutes';
import importRoutes from './routes/importRoutes';
import userRoutes from './routes/userRoutes';
import birthdayRoutes from './routes/birthday.routes';
import { BirthdayAutomationService } from './services/BirthdayAutomationService';
import systemSettingsRoutes from './routes/systemSettingsRoutes';
import { DashboardAutomationService } from './services/DashboardAutomationService';


dotenv.config();

import path from 'path';
import * as XLSX from 'xlsx';

const app = express();
const port = 5001; // Force 5001 in production to avoid conflicts

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

import dashboardRoutes from './routes/dashboardRoutes';

app.use('/api/campaigns', campaignRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/contacts', contactRoutes);
app.use('/api/lists', listRoutes);
app.use('/api/import', importRoutes);
app.use('/api/users', userRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/birthdays', birthdayRoutes);
app.use('/api/system-settings', systemSettingsRoutes);

// Ruta dedicada para descargar la plantilla actualizada de importación de contactos
app.get('/api/downloads/Plantilla_Importacion_Contactos.xlsx', (_req, res) => {
    const headers = [{
        foto: '',
        RUBRO: '',
        'TÍTULO': '',
        'NOMBRE(S)': '',
        'PRIMER APELLIDO': '',
        'SEGUNDO APELLIDO': '',
        CARGO: '',
        'ORGANISMO ó INSTITUCIÓN': '',
        'CORREO ELECTRÓNICO': '',
        'EMAIL 2': '',
        'EMAIL 3': '',
        'CELULAR/OFICINA PARTICULAR': '',
        'CELULAR 2': '',
        WHATSAPP: '',
        'TEL OFICINA': '',
        'TEL OFICINA 2': '',
        'CUMPLEAÑOS': '',
        Asistente: '',
        'Correo Asistente': '',
        MUNICIPIO: '',
        ESTADO: '',
        PERIODO: ''
    }];

    const worksheet = XLSX.utils.json_to_sheet(headers);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Plantilla');
    const fileBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=Plantilla_Importacion_Contactos.xlsx');
    res.send(Buffer.from(fileBuffer));
});

app.get('/', (req, res) => {
    res.send('Institutional CRM API is running');
});

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});

const birthdayAutomationService = new BirthdayAutomationService();
birthdayAutomationService.start();
const dashboardAutomationService = new DashboardAutomationService();
dashboardAutomationService.start();
