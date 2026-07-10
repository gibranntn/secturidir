import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

type BirthdayContact = {
    id: number;
    nombres: string;
    primerApellido: string;
    segundoApellido: string | null;
    email: string;
    institucion: string | null;
    cumpleanos: Date;
    photoUrl: string | null;
};

export class BirthdayService {
    private static normalizeEmail(email?: string | null) {
        const normalized = email?.trim().toLowerCase();
        return normalized ? normalized : null;
    }

    private static nl2br(text: string) {
        return text.replace(/\n/g, '<br>');
    }

    static async getTodayBirthdays() {
        const contacts = await prisma.contact.findMany({
            where: {
                cumpleanos: { not: null },
                email: { not: null }
            }
        });

        const today = new Date();
        const todayMonth = today.getMonth();
        const todayDay = today.getDate();
        const uniqueContacts = new Map<string, BirthdayContact>();

        for (const contact of contacts) {
            if (!contact.cumpleanos || !contact.email) continue;
            const birthday = new Date(contact.cumpleanos);
            if (birthday.getMonth() !== todayMonth || birthday.getDate() !== todayDay) continue;

            const normalizedEmail = this.normalizeEmail(contact.email);
            if (!normalizedEmail || uniqueContacts.has(normalizedEmail)) continue;

            uniqueContacts.set(normalizedEmail, {
                id: contact.id,
                nombres: contact.nombres,
                primerApellido: contact.primerApellido,
                segundoApellido: contact.segundoApellido,
                email: normalizedEmail,
                institucion: contact.institucion,
                cumpleanos: contact.cumpleanos,
                photoUrl: contact.photoUrl
            });
        }

        return Array.from(uniqueContacts.values());
    }

    static generateBirthdayEmail(contactName: string, customMessage?: string, imageUrl?: string): string {
        const message = customMessage?.trim()
            || `En este día tan especial, queremos enviarte nuestros mejores deseos.
Que este nuevo año de vida esté lleno de éxitos, alegría y momentos inolvidables.`;

        return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 0;
            background-color: #f0f4f8;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            padding: 40px 20px;
        }
        .content {
            background: white;
            border-radius: 20px;
            padding: 40px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.1);
        }
        .title {
            font-size: 32px;
            font-weight: bold;
            color: #667eea;
            margin-bottom: 20px;
        }
        .message {
            font-size: 18px;
            color: #4a5568;
            line-height: 1.6;
            margin-bottom: 30px;
        }
        .image {
            max-width: 100%;
            border-radius: 15px;
            margin: 20px 0;
            box-shadow: 0 5px 20px rgba(0,0,0,0.15);
        }
        .footer {
            margin-top: 30px;
            font-size: 14px;
            color: #a0aec0;
        }
        .cake-emoji {
            font-size: 64px;
            margin-bottom: 20px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="content">
            <div class="cake-emoji">🎂🎉</div>
            <h1 class="title">¡Feliz Cumpleaños!</h1>
            <p class="message">
                Querido/a <strong>${contactName}</strong>,<br><br>
                ${this.nl2br(message)}
            </p>
            ${imageUrl ? `<img src="${imageUrl}" alt="Felicitación" class="image" />` : ''}
            <p class="message">
                ¡Que tengas un día maravilloso!<br>
                Con cariño,<br>
                <strong>Equipo de Turismo</strong>
            </p>
            <div class="footer">
                Este mensaje fue enviado automáticamente por el sistema CRM de Turismo
            </div>
        </div>
    </div>
</body>
</html>
        `;
    }

    static generateCustomBirthdayEmail(template: string, contact: BirthdayContact, imageUrl?: string): string {
        const fullName = `${contact.nombres} ${contact.primerApellido} ${contact.segundoApellido || ''}`.trim();
        const firstName = contact.nombres?.split(' ')[0] || contact.nombres;

        return template
            .split('{{nombre}}').join(fullName)
            .split('{{primer_nombre}}').join(firstName)
            .split('{{email}}').join(contact.email)
            .split('{{institucion}}').join(contact.institucion || '')
            .split('{{imagen_url}}').join(imageUrl || '');
    }
}
