import prisma from '../config/db';

export class EventService {
    async createEvent(data: { name: string; date: Date | string }) {
        return await prisma.event.create({
            data: {
                name: data.name,
                date: new Date(data.date)
            }
        });
    }

    async getEvents() {
        return await prisma.event.findMany({
            orderBy: { date: 'asc' },
            include: {
                _count: {
                    select: { guests: true }
                }
            }
        });
    }

    async getEventById(id: number) {
        return await prisma.event.findUnique({
            where: { id },
            include: {
                guests: {
                    include: {
                        contact: true,
                        assignedUser: true
                    }
                }
            }
        });
    }

    async addGuestsFromLists(eventId: number, listIds: number[]) {
        // 1. Get all potential contacts with their hierarchy info
        const candidates = await prisma.listMember.findMany({
            where: { listId: { in: listIds } },
            include: {
                contact: true,
                list: { select: { hierarchy: true } }
            }
        });

        // 2. Group by normalize Email and find the "Best" candidate for each email (Lowest Hierarchy value)
        const bestCandidates = new Map<string, { contactId: number, hierarchy: number, email: string }>();

        for (const candidate of candidates) {
            if (!candidate.contact.email) continue;

            const email = candidate.contact.email.toLowerCase().trim();
            const hierarchy = candidate.customHierarchy ?? candidate.list.hierarchy;

            const existing = bestCandidates.get(email);
            if (!existing || hierarchy < existing.hierarchy) {
                bestCandidates.set(email, {
                    contactId: candidate.contactId,
                    hierarchy,
                    email
                });
            }
        }

        // 3. Fetch existing guests to check for overlaps/upgrades
        const existingGuests = await prisma.eventGuest.findMany({
            where: { eventId },
            include: { contact: true }
        });

        const existingMap = new Map<string, { id: number, contactId: number }>();
        for (const guest of existingGuests) {
            if (guest.contact.email) {
                existingMap.set(guest.contact.email.toLowerCase().trim(), {
                    id: guest.id,
                    contactId: guest.contactId
                });
            }
        }

        let addedCount = 0;
        let updatedCount = 0;
        const operations: any[] = [];

        // 4. Process Best Candidates
        for (const [email, candidate] of bestCandidates) {
            const existing = existingMap.get(email);

            if (existing) {
                // Check if we should upgrade? 
                // To be safe, we need to know the hierarchy of the EXISTING guest.
                // We'll fetch the best hierarchy for the existing contact.
                const currentGuestBestTier = await prisma.listMember.findFirst({
                    where: { contactId: existing.contactId },
                    orderBy: [
                        { list: { hierarchy: 'asc' } }
                    ],
                    include: { list: true }
                });

                const currentHierarchy = currentGuestBestTier?.list.hierarchy ?? 999;

                if (candidate.hierarchy < currentHierarchy) {
                    // Upgrade! The new candidate is from a higher priority list
                    operations.push(
                        prisma.eventGuest.update({
                            where: { id: existing.id },
                            data: { contactId: candidate.contactId }
                        })
                    );
                    updatedCount++;
                }
            } else {
                // Create new guest
                operations.push(
                    prisma.eventGuest.create({
                        data: {
                            eventId,
                            contactId: candidate.contactId
                        }
                    })
                );
                addedCount++;
            }
        }

        // 5. Execute in simplified transaction (chunks if necessary, but assuming manageable size for now)
        // Note: We used `await` in the loop (findFirst), which breaks the pure transaction model a bit for speed
        // but ensures correctness. For bulk operations, we can optimize `currentGuestBestTier` fetching if needed.

        await prisma.$transaction(operations);

        return { added: addedCount, updated: updatedCount };
    }

    /**
     * Distributes guests evenly among a list of users.
     */
    async distributeGuests(eventId: number, userIds: number[]) {
        if (userIds.length === 0) throw new Error("No users provided for distribution");

        // 1. Get all unassigned guests (or all guests if re-distributing)
        const guests = await prisma.eventGuest.findMany({
            where: { eventId: eventId },
            orderBy: { id: 'asc' } // Ensure deterministic order
        });

        const totalGuests = guests.length;
        const totalUsers = userIds.length;
        const baseCount = Math.floor(totalGuests / totalUsers);
        const remainder = totalGuests % totalUsers;

        let currentGuestIndex = 0;
        const updates = [];

        // 2. Distribute
        for (let i = 0; i < totalUsers; i++) {
            const userId = userIds[i];
            // Distribute remainder to the first few users
            const countForThisUser = baseCount + (i < remainder ? 1 : 0);

            const guestsForUser = guests.slice(currentGuestIndex, currentGuestIndex + countForThisUser);

            // Prepare updates
            for (const guest of guestsForUser) {
                updates.push(
                    prisma.eventGuest.update({
                        where: { id: guest.id },
                        data: { assignedUserId: userId }
                    })
                );
            }

            currentGuestIndex += countForThisUser;
        }

        // 3. Execute updates in transaction
        await prisma.$transaction(updates);

        return { message: `Distributed ${totalGuests} guests among ${totalUsers} users.` };
    }
    async updateGuestStatus(eventId: number, guestId: number, status: string, notes?: string, contacted?: boolean, confirmationMethod?: string) {
        return await prisma.eventGuest.update({
            where: {
                id: guestId,
                eventId: eventId // Security check to ensure guest belongs to event
            },
            data: {
                status,
                notes,
                contacted,
                confirmationMethod
            }
        });
    }
    async deleteEvent(id: number) {
        // Delete guests first
        await prisma.eventGuest.deleteMany({ where: { eventId: id } });
        return await prisma.event.delete({
            where: { id }
        });
    }
}
