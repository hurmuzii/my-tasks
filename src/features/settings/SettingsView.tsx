import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { Moon, Bell, BellOff, Volume2, Shield } from 'lucide-react';
import { cn } from '../../utils/cn';

export default function SettingsView() {
    const settings = useLiveQuery(() => db.settings.get(1));

    if (!settings) return <div>Loading...</div>;

    const update = (key: keyof typeof settings, value: any) => {
        db.settings.update(1, { [key]: value });
    };

    return (
        <div className="pb-20">
            <h1 className="text-3xl font-bold mb-8">الإعدادات</h1>

            <div className="space-y-6">
                {/* Notifications Section */}
                <Section title="الإشعارات" icon={<Bell size={20} />}>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <label>ساعات الهدوء (DND)</label>
                            <div className="flex gap-2 items-center">
                                <input
                                    type="time"
                                    value={settings.dndStart}
                                    onChange={e => update('dndStart', e.target.value)}
                                    className="bg-dark-bg p-2 rounded-lg border border-white/10"
                                />
                                <span>إلى</span>
                                <input
                                    type="time"
                                    value={settings.dndEnd}
                                    onChange={e => update('dndEnd', e.target.value)}
                                    className="bg-dark-bg p-2 rounded-lg border border-white/10"
                                />
                            </div>
                        </div>

                        <div className="flex justify-between items-center">
                            <label>الحد الأقصى للتنبيهات يومياً</label>
                            <input
                                type="number"
                                value={settings.maxDailyNotifications}
                                onChange={e => update('maxDailyNotifications', parseInt(e.target.value))}
                                className="bg-dark-bg p-2 rounded-lg border border-white/10 w-20 text-center"
                            />
                        </div>

                        <div>
                            <label className="block mb-2">أسلوب التنبيه</label>
                            <div className="grid grid-cols-3 gap-2">
                                {['neutral', 'motivational', 'short'].map(style => (
                                    <button
                                        key={style}
                                        onClick={() => update('notificationStyle', style)}
                                        className={cn(
                                            "p-2 rounded-lg border text-sm transition-all",
                                            settings.notificationStyle === style
                                                ? "bg-primary-500 border-primary-500 text-white"
                                                : "border-white/10 hover:bg-white/5"
                                        )}
                                    >
                                        {style === 'neutral' && 'محايد'}
                                        {style === 'motivational' && 'تحفيزي'}
                                        {style === 'short' && 'مختصر'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </Section>

                {/* Data Management */}
                <Section title="البيانات والخصوصية" icon={<Shield size={20} />}>
                    <button
                        onClick={async () => {
                            if (confirm("هل أنت متأكد؟ سيتم حذف جميع البيانات والعودة للبداية!")) {
                                await db.delete();
                                window.location.reload();
                            }
                        }}
                        className="w-full text-red-400 border border-red-500/20 bg-red-500/10 p-3 rounded-xl hover:bg-red-500/20 transition"
                    >
                        ⚠️ إعادة ضبط المصنع (حذف كل شيء)
                    </button>
                </Section>

                <div className="text-center text-dark-muted text-xs mt-10">
                    الإصدار 1.0.0
                </div>
            </div>
        </div>
    );
}

function Section({ title, icon, children }: { title: string, icon: any, children: React.ReactNode }) {
    return (
        <div className="bg-dark-card rounded-2xl p-6 border border-white/5">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2 text-primary-400">
                {icon} {title}
            </h2>
            {children}
        </div>
    )
}
