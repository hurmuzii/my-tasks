import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { startOfWeek, format, subWeeks } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Check, Plus, Trash, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function WeekView() {
    const currentWeekStart = startOfWeek(new Date(), { weekStartsOn: 6 }).toISOString(); // Week starts on Saturday (Middle East) or Sunday? User didn't specify, defaulting to Sat/Sun. Let's stick to Sat as is common in some regions or Sun. 'ar' locale usually starts Sat.

    const goals = useLiveQuery(() =>
        db.weeklyGoals.where('weekStart').equals(currentWeekStart).toArray()
        , [currentWeekStart]);

    // Fetch History for last 7 days? Or just "Last Week's Summary"
    const history = useLiveQuery(() => db.history.limit(7).toArray());

    return (
        <div className="pb-20">
            <h1 className="text-3xl font-bold bg-gradient-to-l from-purple-400 to-purple-600 bg-clip-text text-transparent mb-8">
                أهداف الأسبوع
            </h1>

            <div className="grid md:grid-cols-2 gap-6">
                <div>
                    <h2 className="font-bold text-xl mb-4">تركيز هذا الأسبوع</h2>
                    <div className="bg-dark-card rounded-2xl p-4 min-h-[300px] border border-white/5">
                        <GoalList weekStart={currentWeekStart} goals={goals || []} />
                    </div>
                </div>

                <div>
                    <h2 className="font-bold text-xl mb-4 text-dark-muted">ملخص الأسبوع الماضي</h2>
                    <LastWeekSummary />
                </div>
            </div>
        </div>
    );
}

function GoalList({ weekStart, goals }: { weekStart: string, goals: any[] }) {
    const [text, setText] = useState('');

    const addGoal = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!text.trim()) return;
        await db.weeklyGoals.add({
            id: crypto.randomUUID(),
            title: text,
            isCompleted: false,
            weekStart
        });
        setText('');
    };

    const toggle = (g: any) => {
        db.weeklyGoals.update(g.id, { isCompleted: !g.isCompleted });
    };

    const remove = (id: string) => {
        db.weeklyGoals.delete(id);
    }

    return (
        <div>
            <form onSubmit={addGoal} className="flex gap-2 mb-4">
                <input
                    value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder="هدف جديد..."
                    className="flex-1 bg-dark-bg border border-white/10 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-primary-500"
                />
                <button type="submit" className="bg-white/10 hover:bg-white/20 p-2 rounded-xl text-white">
                    <Plus size={20} />
                </button>
            </form>
            <div className="space-y-2">
                {goals.map(g => (
                    <div key={g.id} className="flex items-center gap-3 bg-dark-bg/50 p-3 rounded-xl group">
                        <button
                            onClick={() => toggle(g)}
                            className={cn(
                                "w-5 h-5 rounded-md border border-dark-muted flex items-center justify-center transition-colors",
                                g.isCompleted ? "bg-purple-500 border-purple-500 text-white" : "hover:border-purple-400"
                            )}>
                            {g.isCompleted && <Check size={12} strokeWidth={3} />}
                        </button>
                        <span className={cn("flex-1 text-sm", g.isCompleted && "line-through text-dark-muted")}>{g.title}</span>
                        <button onClick={() => remove(g.id)} className="text-dark-muted hover:text-red-400 opacity-0 group-hover:opacity-100 transition"><Trash2 size={14} /></button>
                    </div>
                ))}
            </div>
            {goals.length === 0 && (
                <div className="text-center text-dark-muted text-sm py-10 opacity-50">
                    لا توجد أهداف مضافة
                </div>
            )}
        </div>
    )
}

function LastWeekSummary() {
    // A simple visualization of history
    // In a real app we'd aggregate better.
    return (
        <div className="bg-dark-card rounded-2xl p-6 border border-white/5 opacity-70">
            <p className="text-sm text-dark-muted mb-4">أداءك في المهام اليومية (آخر ٧ أيام)</p>
            {/* Placeholder graph */}
            <div className="flex items-end gap-2 h-32 justify-between">
                {[40, 70, 30, 85, 60, 90, 50].map((h, i) => (
                    <div key={i} className="w-full bg-white/5 rounded-t-lg relative group">
                        <div
                            style={{ height: `${h}%` }}
                            className="bg-primary-500/30 group-hover:bg-primary-500/50 absolute bottom-0 w-full rounded-t-lg transition-all"
                        ></div>
                    </div>
                ))}
            </div>
            <div className="mt-4 text-center text-xs text-dark-muted">
                بيانات تجريبية (سيتم تفعيلها بعد الاستخدام الفعلي)
            </div>
        </div>
    )
}
