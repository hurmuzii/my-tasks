import { db } from '../db/db';
import { format, subDays, isBefore, parseISO } from 'date-fns';

export async function checkDailyReset() {
    const settings = await db.settings.get(1);
    if (!settings) return;

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const lastOpenStr = settings.lastOpenDate;

    if (todayStr !== lastOpenStr) {
        // It's a new day!

        // 1. Archive Yesterday's Stats (approximate, based on current state before reset)
        // NOTE: If user didn't open app yesterday, we might skip archiving explicitly for yesterday, 
        // or just rely on the fact that the last state is what it is. 
        // For simplicity: We take the current state of tasks as "Prev Day Achievement" 
        // IF the last open date was actually yesterday. If it was a week ago, this data is stale.
        // Let's just log the 'reset' event into history for "Yesterday" effectively.

        const tasks = await db.tasks.toArray();
        const completedCount = tasks.filter(t => t.isCompleted).length;

        // We assume the state in DB *is* the state of the last active day.
        // We save it under 'lastOpenStr' date.
        await db.history.put({
            date: lastOpenStr,
            completedTaskCount: completedCount,
            totalTaskCount: tasks.length
        });

        // 2. Reset All Tasks
        // Optimization: Bulk update
        const updates = tasks.map(t => ({
            key: t.id,
            changes: { isCompleted: false, lastCompletedDate: undefined } // Reset
        }));

        await db.tasks.bulkPut(tasks.map(t => ({ ...t, isCompleted: false })));

        // 3. Update Settings
        await db.settings.update(1, { lastOpenDate: todayStr });

        console.log("Daily Reset Performed");
    }
}
