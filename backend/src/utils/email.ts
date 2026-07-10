import nodemailer from 'nodemailer';
import { EmailSenderType, getSenderConfig, createTransporter, isSimulated } from './emailSenders';

interface EmailOptions {
    to: string;
    subject: string;
    html: string;
    attachments?: Array<{
        filename: string;
        path: string;
    }>;
}

/**
 * Send an email using nodemailer
 * Configure SMTP settings in .env file
 * @param options Email content options
 * @param sender Optional sender type for multi-SMTP routing (defaults to 'default')
 */
export async function sendEmail(options: EmailOptions, sender: EmailSenderType = EmailSenderType.default): Promise<void> {
    const config = getSenderConfig(sender);
    const simulate = isSimulated();
    const senderLabel = sender === EmailSenderType.default ? 'default' : sender;

    if (simulate) {
        console.log('\n' + '='.repeat(50));
        console.log(`🚀 [SIMULACIÓN - ${senderLabel.toUpperCase()}] CORREO ELECTRÓNICO`);
        console.log('PARA:    ', options.to);
        console.log('DE:      ', config.from || '(no configurado)');
        console.log('ASUNTO:  ', options.subject);
        console.log('-'.repeat(50));
        console.log('CONTENIDO (HTML):');
        console.log(options.html);
        if (options.attachments && options.attachments.length > 0) {
            console.log('ADJUNTOS:', options.attachments.map((a: any) => a.filename).join(', '));
        }
        console.log('='.repeat(50) + '\n');
        return;
    }

    const transporter = createTransporter(sender);

    await transporter.sendMail({
        from: config.from,
        to: options.to,
        subject: options.subject,
        html: options.html,
        attachments: options.attachments,
    });
}

export { EmailSenderType };
