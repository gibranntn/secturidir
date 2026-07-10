import nodemailer from 'nodemailer';

export enum EmailSenderType {
    default = 'default',
    invitations = 'invitations',
    birthdays = 'birthdays',
    alerts = 'alerts',
}

interface SenderConfig {
    user: string | undefined;
    pass: string | undefined;
    from: string | undefined;
    host: string;
    port: number;
    secure: boolean;
    type: EmailSenderType;
}

const TYPE_ENV_MAP: Record<Exclude<EmailSenderType, 'default'>, { user: string; pass: string; from: string }> = {
    [EmailSenderType.invitations]: {
        user: 'SMTP_USER_INVITATIONS',
        pass: 'SMTP_PASS_INVITATIONS',
        from: 'SMTP_FROM_INVITATIONS',
    },
    [EmailSenderType.birthdays]: {
        user: 'SMTP_USER_BIRTHDAYS',
        pass: 'SMTP_PASS_BIRTHDAYS',
        from: 'SMTP_FROM_BIRTHDAYS',
    },
    [EmailSenderType.alerts]: {
        user: 'SMTP_USER_ALERTS',
        pass: 'SMTP_PASS_ALERTS',
        from: 'SMTP_FROM_ALERTS',
    },
};

export function getSenderConfig(type: EmailSenderType = EmailSenderType.default): SenderConfig {
    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.SMTP_PORT || '587');
    const secure = process.env.SMTP_SECURE === 'true';

    if (type === EmailSenderType.default) {
        return {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
            from: process.env.SMTP_FROM || process.env.SMTP_USER,
            host,
            port,
            secure,
            type,
        };
    }

    const envKeys = TYPE_ENV_MAP[type];
    const user = process.env[envKeys.user] || process.env.SMTP_USER;
    const pass = process.env[envKeys.pass] || process.env.SMTP_PASS;
    const from = process.env[envKeys.from] || process.env.SMTP_FROM || user;

    return {
        user,
        pass,
        from,
        host,
        port,
        secure,
        type,
    };
}

export function createTransporter(type: EmailSenderType = EmailSenderType.default) {
    const config = getSenderConfig(type);
    return nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: {
            user: config.user,
            pass: config.pass,
        },
    });
}

export function isSimulated(): boolean {
    return process.env.SIMULATE_EMAIL === 'true' || !process.env.SMTP_USER;
}
