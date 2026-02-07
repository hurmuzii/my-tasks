import Dexie, { Table } from 'dexie';

export interface Task {
    id: string;
    title: string;
    section: 'important' | 'medium' | 'less';
    order: number;
    reminderTime?: string; // HH:MM
    isCompleted: boolean;
    lastCompletedDate?: string; // YYYY-MM-DD
}

export interface WeeklyGoal {
    id: string;
    title: string;
    isCompleted: boolean;
    weekStart: string; // YYYY-MM-DD of the Sunday/Monday
}

export interface BookAction {
    id: string;
    bookTitle: string;
    idea: string;
    steps: string;
    dateAdded: string;
    status: 'active' | 'done' | 'stopped';
    linkedTaskId?: string;
}

export interface HistoryRecord {
    date: string; // YYYY-MM-DD (Primary Key)
    completedTaskCount: number;
    totalTaskCount: number;
    achievements?: string[]; // user logs
}

export interface AppSettings {
    id: number; // Single record, id=1
    dndStart: string;
    dndEnd: string;
    maxDailyNotifications: number;
    notificationStyle: 'neutral' | 'motivational' | 'short';
    lastOpenDate: string; // Used for daily reset check
}

class DailyRoutineDB extends Dexie {
    tasks!: Table<Task>;
    weeklyGoals!: Table<WeeklyGoal>;
    bookActions!: Table<BookAction>;
    history!: Table<HistoryRecord>;
    settings!: Table<AppSettings>;

    constructor() {
        super('DailyRoutineDB');
        this.version(1).stores({
            tasks: 'id, section, order',
            weeklyGoals: 'id, weekStart',
            bookActions: 'id, status',
            history: 'date',
            settings: 'id'
        });
    }
}

export const db = new DailyRoutineDB();

export const SECTIONS = {
    IMPORTANT: 'important',
    MEDIUM: 'medium',
    LESS: 'less'
} as const;

export const INITIAL_TASKS: Omit<Task, 'id' | 'order' | 'isCompleted'>[] = [
    // Important - Early Morning
    { title: 'صلاة الفجر، قرآن، أذكار الصباح', section: 'important', reminderTime: '05:00' },
    { title: 'علاج دهن، قطرات، مرطب، علاج شعر', section: 'important', reminderTime: '06:00' },
    { title: 'المنتج الرقمي (إنشاء أو نشر)', section: 'important', reminderTime: '07:00' },
    { title: 'تعلم تحليل البيانات (3 ساعات)', section: 'important', reminderTime: '09:00' },

    // Important - Through Day
    { title: 'صلاة ظهر، عصر، عشاء، قيام', section: 'important', reminderTime: '12:30' },
    { title: 'تعلم الإنجليزية', section: 'important', reminderTime: '16:00' },
    { title: 'أذكار المساء', section: 'important', reminderTime: '17:00' },

    // Important - End Day
    { title: 'علاج نهاية اليوم (دهن، قطرات..)', section: 'important', reminderTime: '22:00' },

    // Medium
    { title: 'قراءة كتاب', section: 'medium', reminderTime: '21:00' },
    { title: 'كورس حياكة', section: 'medium' },
    { title: 'النوم مبكراً (12-1 ص)', section: 'medium', reminderTime: '23:30' },

    // Less
    { title: 'مشاهدة مسلسل', section: 'less' },
];

export async function seedDatabase() {
    const count = await db.tasks.count();
    if (count === 0) {
        const tasksWithIds = INITIAL_TASKS.map((t, index) => ({
            ...t,
            id: crypto.randomUUID(),
            order: index,
            isCompleted: false
        }));
        await db.tasks.bulkAdd(tasksWithIds);

        // Default Settings
        await db.settings.put({
            id: 1,
            dndStart: '23:00',
            dndEnd: '08:00',
            maxDailyNotifications: 5,
            notificationStyle: 'motivational',
            lastOpenDate: new Date().toISOString().split('T')[0]
        });
    }
}
