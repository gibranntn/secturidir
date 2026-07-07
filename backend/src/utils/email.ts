import nodemailer from 'nodemailer';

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
 */
export async function sendEmail(options: EmailOptions): Promise<void> {
    // Create transporter
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });

    // Use SIMULATE_EMAIL env var to toggle between real and simulated emails
    const simulate = process.env.SIMULATE_EMAIL === 'true' || !process.env.SMTP_USER;

    if (simulate) {
        console.log('\n' + '='.repeat(50));
        console.log('🚀 [SIMULACIÓN] CORREO ELECTRÓNICO');
        console.log('PARA:    ', options.to);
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

    // Send real email
    await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: options.to,
        subject: options.subject,
        html: options.html,
        attachments: options.attachments,
    });
}
