import { useEffect } from 'react';
import { db, SECTIONS } from '../db/db';

export function useSmartNotifications() {
    useEffect(() => {
        // Check permission
        if (Notification.permission === 'default') {
            Notification.requestPermission();
        }

        const checkInterval = setInterval(async () => {
            await checkAndSendNotification();
        }, 15 * 60 * 1000); // Check every 15 minutes roughly.

        return () => clearInterval(checkInterval);
    }, []);
}

async function checkAndSendNotification() {
    if (Notification.permission !== 'granted') return;

    const settings = await db.settings.get(1);
    const tasks = await db.tasks.toArray();

    // Time Check
    const now = new Date();
    const currentHour = now.getHours();

    // Check DND
    if (settings) {
        const [dndStartH] = settings.dndStart.split(':').map(Number);
        const [dndEndH] = settings.dndEnd.split(':').map(Number);

        // Simple DND logic
        if (dndStartH > dndEndH) {
            // Example: 23:00 to 08:00
            if (currentHour >= dndStartH || currentHour < dndEndH) return;
        } else {
            if (currentHour >= dndStartH && currentHour < dndEndH) return;
        }
    }

    // Logic:
    const importantPending = tasks.filter(t => t.section === SECTIONS.IMPORTANT && !t.isCompleted);
    const mediumPending = tasks.filter(t => t.section === SECTIONS.MEDIUM && !t.isCompleted);

    let title = "";
    let body = "";

    // A) If Important pending
    if (importantPending.length > 0) {
        // Pick the first one based on order or time
        const next = importantPending[0];
        title = "تذكير: لم تكمل مهامك المهمة 🚨";
        body = `ابدأ بـ: ${next.title}`;
    }
    // B) If All Important done, suggest Medium
    else if (mediumPending.length > 0) {
        title = "عمل رائع! 🌟";
        body = `لديك وقت لـ: ${mediumPending[0].title}؟`;
    }

    if (title && body) {
        new Notification(title, { body, icon: '/vite.svg' });
    }
}
