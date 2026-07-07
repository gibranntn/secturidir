import fs from 'fs';
import path from 'path';

type BirthdayHistoryEntry = {
    id: string;
    createdAt: string;
    createdBy?: {
        userId?: number;
        email?: string;
    };
    subject: string;
    messageMode: 'standard' | 'customHtml';
    standardMessage?: string;
    customHtml?: string;
    imageUrl?: string;
    sent: number;
    failed: number;
    recipients: Array<{
        contact: string;
        email: string;
        status: 'sent' | 'failed';
        error?: string;
    }>;
};

export class BirthdayHistoryService {
    private static getHistoryPath() {
        const historyDir = path.join(__dirname, '../../uploads/birthday');
        if (!fs.existsSync(historyDir)) {
            fs.mkdirSync(historyDir, { recursive: true });
        }
        return path.join(historyDir, 'history.json');
    }

    static getHistory(): BirthdayHistoryEntry[] {
        const historyPath = this.getHistoryPath();
        if (!fs.existsSync(historyPath)) {
            return [];
        }

        try {
            const raw = fs.readFileSync(historyPath, 'utf8');
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            console.error('Error reading birthday history:', error);
            return [];
        }
    }

    static saveEntry(entry: BirthdayHistoryEntry) {
        const history = this.getHistory();
        history.unshift(entry);
        const historyPath = this.getHistoryPath();
        fs.writeFileSync(historyPath, JSON.stringify(history.slice(0, 100), null, 2), 'utf8');
    }
}
