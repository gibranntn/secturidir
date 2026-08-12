import fs from 'fs';
import path from 'path';

type ReminderHistoryEntry = {
    id: string;
    createdAt: string;
    createdBy?: {
        userId?: number;
        email?: string;
    };
    mode: 'manual' | 'automatic';
    sentCount: number;
    skippedCount: number;
    errorCount: number;
    totalListsNeedingAttention: number;
    stageCounts: {
        yellowInitial: number;
        yellowRepeat: number;
        preRed: number;
        red: number;
    };
};

export class DashboardReminderHistoryService {
    private static getHistoryPath() {
        const historyDir = path.join(__dirname, '../../uploads/dashboard');
        if (!fs.existsSync(historyDir)) {
            fs.mkdirSync(historyDir, { recursive: true });
        }
        return path.join(historyDir, 'reminder-history.json');
    }

    static getHistory(): ReminderHistoryEntry[] {
        const historyPath = this.getHistoryPath();
        if (!fs.existsSync(historyPath)) {
            return [];
        }

        try {
            const raw = fs.readFileSync(historyPath, 'utf8');
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            console.error('Error reading dashboard reminder history:', error);
            return [];
        }
    }

    static saveEntry(entry: ReminderHistoryEntry) {
        const history = this.getHistory();
        history.unshift(entry);
        const historyPath = this.getHistoryPath();
        fs.writeFileSync(historyPath, JSON.stringify(history.slice(0, 100), null, 2), 'utf8');
    }
}
