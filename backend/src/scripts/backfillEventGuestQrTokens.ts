import crypto from 'crypto';
import prisma from '../config/db';

async function main() {
    const guests = await prisma.eventGuest.findMany({
        where: {
            OR: [
                { qrToken: null },
                { qrToken: '' }
            ]
        },
        select: { id: true }
    });

    if (guests.length === 0) {
        console.log('No hay invitados pendientes de qrToken.');
        return;
    }

    for (const guest of guests) {
        await prisma.eventGuest.update({
            where: { id: guest.id },
            data: {
                qrToken: crypto.randomUUID().replace(/-/g, '')
            }
        });
    }

    console.log(`Se actualizaron ${guests.length} invitados con qrToken.`);
}

main()
    .catch((error) => {
        console.error('Error backfilling qrToken:', error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
