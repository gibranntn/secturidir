import { Router } from 'express';
import { BirthdayService } from '../services/BirthdayService';
import { BirthdayHistoryService } from '../services/BirthdayHistoryService';
import { sendEmail } from '../utils/email';
import { EmailSenderType } from '../utils/emailSenders';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken } from '../middleware/authMiddleware';

const router = Router();
router.use(authenticateToken);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = path.join(__dirname, '../../uploads/birthday');
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueName = `birthday-${Date.now()}${path.extname(file.originalname)}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);

        if (extname && mimetype) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten imágenes (jpeg, jpg, png, gif)'));
        }
    }
});

router.get('/today', async (req, res) => {
    try {
        const birthdays = await BirthdayService.getTodayBirthdays();
        res.json({
            count: birthdays.length,
            contacts: birthdays.map(contact => ({
                id: contact.id,
                nombre: `${contact.nombres} ${contact.primerApellido}`,
                email: contact.email,
                institucion: contact.institucion,
                cumpleanos: contact.cumpleanos,
                photoUrl: contact.photoUrl
            }))
        });
    } catch (error) {
        console.error('Error fetching birthdays:', error);
        res.status(500).json({ error: 'Error al obtener cumpleaños' });
    }
});

router.get('/history', async (req, res) => {
    try {
        res.json(BirthdayHistoryService.getHistory());
    } catch (error) {
        console.error('Error fetching birthday history:', error);
        res.status(500).json({ error: 'Error al obtener historial de cumpleaños' });
    }
});

router.post('/send', upload.single('image'), async (req: any, res) => {
    try {
        const birthdays = await BirthdayService.getTodayBirthdays();

        if (birthdays.length === 0) {
            return res.status(404).json({
                error: 'No hay personas con cumpleaños hoy'
            });
        }

        const subject = String(req.body.subject || '🎂 ¡Feliz Cumpleaños!').trim();
        const messageMode = req.body.messageMode === 'customHtml' ? 'customHtml' : 'standard';
        const standardMessage = String(req.body.message || '').trim();
        const customHtml = String(req.body.customHtml || '').trim();

        if (messageMode === 'customHtml' && !customHtml) {
            return res.status(400).json({ error: 'Debes proporcionar el HTML personalizado del correo.' });
        }

        let imageUrl: string | undefined;
        if (req.file) {
            imageUrl = `${req.protocol}://${req.get('host')}/uploads/birthday/${req.file.filename}`;
        }

        const results: Array<{
            contact: string;
            email: string;
            status: 'sent' | 'failed';
            error?: string;
        }> = [];

        for (const contact of birthdays) {
            const fullName = `${contact.nombres} ${contact.primerApellido}`;
            const htmlContent = messageMode === 'customHtml'
                ? BirthdayService.generateCustomBirthdayEmail(customHtml, contact, imageUrl)
                : BirthdayService.generateBirthdayEmail(fullName, standardMessage, imageUrl);

            try {
                await sendEmail({
                    to: contact.email,
                    subject,
                    html: htmlContent
                }, EmailSenderType.birthdays);

                results.push({
                    contact: fullName,
                    email: contact.email,
                    status: 'sent'
                });
            } catch (emailError) {
                console.error(`Error sending email to ${contact.email}:`, emailError);
                results.push({
                    contact: fullName,
                    email: contact.email,
                    status: 'failed',
                    error: emailError instanceof Error ? emailError.message : 'Unknown error'
                });
            }
        }

        const payload = {
            message: 'Proceso de envío completado',
            sent: results.filter(r => r.status === 'sent').length,
            failed: results.filter(r => r.status === 'failed').length,
            results
        };

        BirthdayHistoryService.saveEntry({
            id: `birthday-send-${Date.now()}`,
            createdAt: new Date().toISOString(),
            createdBy: {
                userId: req.user?.id,
                email: req.user?.email
            },
            subject,
            messageMode,
            standardMessage: messageMode === 'standard' ? standardMessage : undefined,
            customHtml: messageMode === 'customHtml' ? customHtml : undefined,
            imageUrl,
            sent: payload.sent,
            failed: payload.failed,
            recipients: results
        });

        res.json(payload);
    } catch (error) {
        console.error('Error sending birthday emails:', error);
        res.status(500).json({
            error: 'Error al enviar correos de cumpleaños',
            details: error instanceof Error ? error.message : 'Unknown error'
        });
    }
});

export default router;
