import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, BookAction } from '../../db/db';
import { Book, Plus, ChevronDown, CheckCircle2, Circle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../utils/cn';

export default function BooksView() {
    const actions = useLiveQuery(() => db.bookActions.toArray());
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');

    const filteredActions = actions?.filter(a => filter === 'all' ? true : a.status === filter) || [];

    return (
        <div className="pb-20">
            <header className="mb-8 flex justify-between items-center">
                <h1 className="text-3xl font-bold bg-gradient-to-l from-emerald-400 to-emerald-600 bg-clip-text text-transparent">
                    كتب وتطبيقات
                </h1>
                <button
                    onClick={() => setIsAddOpen(true)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-bold shadow-lg shadow-emerald-900/20"
                >
                    <Plus size={18} />
                    أضف فكرة
                </button>
            </header>

            {/* Filters */}
            <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                {['all', 'active', 'done'].map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f as any)}
                        className={cn(
                            "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap border transition-all",
                            filter === f
                                ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                                : "border-white/10 text-dark-muted hover:bg-white/5"
                        )}
                    >
                        {f === 'all' && 'الكل'}
                        {f === 'active' && 'جاري التطبيق'}
                        {f === 'done' && 'تم التطبيق'}
                    </button>
                ))}
            </div>

            <div className="space-y-4">
                {filteredActions.map(action => (
                    <BookActionCard key={action.id} action={action} />
                ))}
                {filteredActions.length === 0 && (
                    <div className="text-center py-20 text-dark-muted opacity-50">
                        <Book size={48} className="mx-auto mb-4 opacity-20" />
                        <p>لا توجد عناصر هنا</p>
                    </div>
                )}
            </div>

            <AddBookActionModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
        </div>
    );
}

function BookActionCard({ action }: { action: BookAction }) {
    const [isExpanded, setIsExpanded] = useState(false);

    const toggleStatus = () => {
        const newStatus = action.status === 'done' ? 'active' : 'done';
        db.bookActions.update(action.id, { status: newStatus });
    }

    return (
        <div className="bg-dark-card rounded-2xl p-4 border border-white/5 overflow-hidden">
            <div className="flex justify-between items-start gap-3">
                <button onClick={toggleStatus} className={cn("mt-1", action.status === 'done' ? "text-emerald-500" : "text-dark-muted")}>
                    {action.status === 'done' ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                </button>
                <div className="flex-1" onClick={() => setIsExpanded(!isExpanded)}>
                    <div className="flex justify-between items-start">
                        <h3 className={cn("font-bold text-lg", action.status === 'done' && "line-through text-dark-muted")}>{action.idea}</h3>
                        <span className="text-xs bg-white/5 px-2 py-1 rounded text-dark-muted truncate max-w-[100px]">{action.bookTitle}</span>
                    </div>
                    <p className="text-dark-muted text-sm mt-1 line-clamp-2">{action.steps}</p>
                </div>
            </div>
        </div>
    )
}

function AddBookActionModal({ isOpen, onClose }: { isOpen: boolean, onClose: () => void }) {
    const [book, setBook] = useState('');
    const [idea, setIdea] = useState('');
    const [steps, setSteps] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!idea) return;

        await db.bookActions.add({
            id: crypto.randomUUID(),
            bookTitle: book,
            idea,
            steps,
            dateAdded: new Date().toISOString(),
            status: 'active'
        });

        onClose();
        setBook(''); setIdea(''); setSteps('');
    }

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-dark-surface w-full max-w-lg rounded-2xl p-6 border border-white/10">
                <h2 className="text-xl font-bold mb-6">أضف فكرة من كتاب</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm text-dark-muted mb-1">الكتاب</label>
                        <input className="input-std" value={book} onChange={e => setBook(e.target.value)} placeholder="اسم الكتاب" />
                    </div>
                    <div>
                        <label className="block text-sm text-dark-muted mb-1">الفكرة / المبدأ</label>
                        <input className="input-std" value={idea} onChange={e => setIdea(e.target.value)} placeholder="عنوان الفكرة" />
                    </div>
                    <div>
                        <label className="block text-sm text-dark-muted mb-1">خطوات التطبيق</label>
                        <textarea className="input-std min-h-[100px]" value={steps} onChange={e => setSteps(e.target.value)} placeholder="كيف ستطبقها؟" />
                    </div>
                    <div className="flex gap-3 pt-4">
                        <button type="button" onClick={onClose} className="btn-secondary flex-1">إلغاء</button>
                        <button type="submit" className="btn-primary flex-1">حفظ</button>
                    </div>
                </form>
            </div>
        </div>
    )
}
