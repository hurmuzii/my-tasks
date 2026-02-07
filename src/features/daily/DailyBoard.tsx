import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, Task, SECTIONS } from '../../db/db';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { Plus, Trash2, Check, Clock, MoreVertical, Edit2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import { motion, AnimatePresence } from 'framer-motion';

export default function DailyBoard() {
    const tasks = useLiveQuery(() => db.tasks.orderBy('order').toArray());
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);

    // Group tasks
    const sections = {
        [SECTIONS.IMPORTANT]: tasks?.filter(t => t.section === SECTIONS.IMPORTANT) || [],
        [SECTIONS.MEDIUM]: tasks?.filter(t => t.section === SECTIONS.MEDIUM) || [],
        [SECTIONS.LESS]: tasks?.filter(t => t.section === SECTIONS.LESS) || [],
    };

    const onDragEnd = async (result: DropResult) => {
        if (!result.destination) return;

        // Simplistic reorder implementation:
        // If we move across sections or within, we assume the user wants to essentially "update" the list order
        // In a real app with persistent reliable ordering we might need a linked list or floating point.
        // For this prototype, 'order' is just an index we maintain.

        const sourceSection = result.source.droppableId as Task['section'];
        const destSection = result.destination.droppableId as Task['section'];

        // Optimistic Update can be tricky with Dexie directly, 
        // so we will just perform the DB update and let useLiveQuery refresh.
        // To enable DnD without flicker we might need local state mirroring, but let's try direct first.

        // We need to re-assign orders for ALL items in destination (and source if different)
        const sourceItems = [...sections[sourceSection]];
        const destItems = sourceSection === destSection ? sourceItems : [...sections[destSection]];

        const [movedItem] = sourceItems.splice(result.source.index, 1);
        const updatedItem = { ...movedItem, section: destSection };

        if (sourceSection === destSection) {
            sourceItems.splice(result.destination.index, 0, updatedItem);
            // Re-index
            await Promise.all(sourceItems.map((t, i) => db.tasks.update(t.id, { order: i })));
        } else {
            destItems.splice(result.destination.index, 0, updatedItem);
            // Re-index both
            await Promise.all(sourceItems.map((t, i) => db.tasks.update(t.id, { order: i })));
            await Promise.all(destItems.map((t, i) => db.tasks.update(t.id, { order: i, section: destSection })));
        }
    };

    const handleEditSave = async (task: Partial<Task>) => {
        if (editingTask && task.title) {
            await db.tasks.update(editingTask.id, {
                title: task.title,
                section: task.section,
                reminderTime: task.reminderTime
            });
            setEditingTask(null);
        }
    };

    return (
        <div className="pb-20">
            <header className="mb-8 flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold bg-gradient-to-l from-primary-400 to-primary-600 bg-clip-text text-transparent">
                        لوحة المهام
                    </h1>
                    <p className="text-dark-muted mt-1">رتب يومك، أنجز أولوياتك.</p>
                </div>
                <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="bg-primary-600 hover:bg-primary-500 text-white p-3 rounded-full shadow-lg shadow-primary-900/20 active:scale-95 transition"
                >
                    <Plus size={24} />
                </button>
            </header>

            {/* Progress Bar */}
            <div className="mb-8">
                <DailyProgress tasks={tasks || []} />
            </div>

            <DragDropContext onDragEnd={onDragEnd}>
                <div className="space-y-6">
                    <SectionColumn
                        id={SECTIONS.IMPORTANT}
                        title="🔥 مهم جداً (الأولوية)"
                        tasks={sections[SECTIONS.IMPORTANT]}
                        color="border-red-500/50"
                        onEdit={setEditingTask}
                    />
                    <SectionColumn
                        id={SECTIONS.MEDIUM}
                        title="✨ متوسط الأهمية"
                        tasks={sections[SECTIONS.MEDIUM]}
                        color="border-yellow-500/50"
                        onEdit={setEditingTask}
                    />
                    <SectionColumn
                        id={SECTIONS.LESS}
                        title="☕ أقل أهمية"
                        tasks={sections[SECTIONS.LESS]}
                        color="border-blue-500/50"
                        onEdit={setEditingTask}
                    />
                </div>
            </DragDropContext>

            <AddTaskModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />

            {/* Reuse AddTaskModal logic or create separate? Reuse seems efficient if we tweak props */}
            {editingTask && (
                <TaskModal
                    isOpen={!!editingTask}
                    onClose={() => setEditingTask(null)}
                    initialData={editingTask}
                    onSave={handleEditSave}
                    mode="edit"
                />
            )}
        </div>
    );
}

function SectionColumn({ id, title, tasks, color, onEdit }: { id: string, title: string, tasks: Task[], color: string, onEdit: (t: Task) => void }) {
    return (
        <div className={`bg-dark-card rounded-2xl p-4 border-r-4 ${color}`}>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                {title}
                <span className="text-xs bg-white/5 py-0.5 px-2 rounded-full text-dark-muted font-normal">{tasks.length}</span>
            </h2>

            <Droppable droppableId={id}>
                {(provided) => (
                    <div
                        {...provided.droppableProps}
                        ref={provided.innerRef}
                        className="space-y-3 min-h-[50px]"
                    >
                        {tasks.map((task, index) => (
                            <Draggable key={task.id} draggableId={task.id} index={index}>
                                {(provided, snapshot) => (
                                    <TaskCard
                                        task={task}
                                        provided={provided}
                                        isDragging={snapshot.isDragging}
                                        onEdit={() => onEdit(task)}
                                    />
                                )}
                            </Draggable>
                        ))}
                        {provided.placeholder}
                    </div>
                )}
            </Droppable>
        </div>
    );
}

function TaskCard({ task, provided, isDragging, onEdit }: { task: Task, provided: any, isDragging: boolean, onEdit: () => void }) {
    const toggleComplete = () => {
        db.tasks.update(task.id, { isCompleted: !task.isCompleted });
    };

    const deleteTask = async () => {
        if (confirm('حذف المهمة؟')) {
            await db.tasks.delete(task.id);
        }
    }

    return (
        <div
            ref={provided.innerRef}
            {...provided.draggableProps}
            // Create a specific handle instead of the whole card
            className={cn(
                "bg-dark-surface p-4 rounded-xl border border-white/5 flex items-center gap-3 group transition-colors relative",
                isDragging ? "shadow-2xl ring-2 ring-primary-500 z-50 bg-dark-card" : "hover:border-white/10",
                task.isCompleted && "opacity-60 bg-transparent border-dashed"
            )}
        >
            <button
                onClick={toggleComplete}
                className={cn(
                    "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer",
                    task.isCompleted ? "bg-green-500 border-green-500 text-white" : "border-dark-muted hover:border-primary-400"
                )}
            >
                {task.isCompleted && <Check size={14} strokeWidth={3} />}
            </button>

            <div className="flex-1 min-w-0 cursor-pointer" onClick={onEdit} title="انقر للتعديل">
                <p className={cn("font-medium truncate", task.isCompleted && "line-through text-dark-muted")}>
                    {task.title}
                </p>
                {task.reminderTime && (
                    <div className="flex items-center gap-1 text-xs text-primary-400 mt-1">
                        <Clock size={12} />
                        <span>{task.reminderTime}</span>
                    </div>
                )}
            </div>

            <div className="flex items-center gap-1 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={onEdit} className="text-dark-muted hover:text-primary-400 p-2">
                    <Edit2 size={16} />
                </button>
                <button onClick={deleteTask} className="text-dark-muted hover:text-red-400 p-2">
                    <Trash2 size={16} />
                </button>
                {/* Drag Handle */}
                <div
                    {...provided.dragHandleProps}
                    className="text-dark-muted hover:text-white cursor-grab active:cursor-grabbing p-2"
                >
                    <MoreVertical size={16} />
                </div>
            </div>
        </div>
    );
}

function DailyProgress({ tasks }: { tasks: Task[] }) {
    const total = tasks.length;
    const completed = tasks.filter(t => t.isCompleted).length;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

    return (
        <div className="bg-dark-card rounded-2xl p-6 relative overflow-hidden">
            <div className="relative z-10 flex justify-between items-end mb-2">
                <div>
                    <div className="text-dark-muted text-sm mb-1">إنجاز اليوم</div>
                    <div className="text-3xl font-bold font-mono">{percent}%</div>
                </div>
                <div className="text-right">
                    <span className="text-primary-400 font-bold">{completed}</span>
                    <span className="text-dark-muted">/{total}</span>
                </div>
            </div>
            {/* Bar */}
            <div className="h-2 bg-dark-bg rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percent}%` }}
                    className="h-full bg-primary-500"
                />
            </div>
        </div>
    )
}

// Renamed and upgraded Modal
function TaskModal({ isOpen, onClose, initialData, onSave, mode = 'add' }: {
    isOpen: boolean,
    onClose: () => void,
    initialData?: Partial<Task>,
    onSave?: (t: Partial<Task>) => void,
    mode?: 'add' | 'edit'
}) {
    const [title, setTitle] = useState(initialData?.title || '');
    const [section, setSection] = useState<Task['section']>(initialData?.section || SECTIONS.IMPORTANT);
    const [time, setTime] = useState(initialData?.reminderTime || '');

    useEffect(() => {
        if (isOpen && initialData) {
            setTitle(initialData.title || '');
            setSection(initialData.section || SECTIONS.IMPORTANT);
            setTime(initialData.reminderTime || '');
        } else if (isOpen && !initialData) {
            setTitle('');
            setSection(SECTIONS.IMPORTANT);
            setTime('');
        }
    }, [isOpen, initialData]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim()) return;

        if (mode === 'add') {
            // Get max order
            const lastTask = await db.tasks.where('section').equals(section).last();
            const order = lastTask ? lastTask.order + 1 : 0;

            await db.tasks.add({
                id: crypto.randomUUID(),
                title,
                section,
                order,
                reminderTime: time || undefined,
                isCompleted: false
            });
        } else if (mode === 'edit' && onSave) {
            onSave({ title, section, reminderTime: time });
        }

        onClose();
        setTitle('');
        setTime('');
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-end md:items-center justify-center p-4">
            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="bg-dark-surface w-full max-w-md rounded-2xl p-6 border border-white/10"
            >
                <h2 className="text-xl font-bold mb-6">{mode === 'add' ? 'مهمة جديدة' : 'تعديل المهمة'}</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm text-dark-muted mb-1">العنوان</label>
                        <input
                            autoFocus
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            className="w-full bg-dark-bg border border-white/10 rounded-xl p-3 focus:outline-none focus:border-primary-500"
                            placeholder="ماذا تريد أن تنجز؟"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm text-dark-muted mb-1">الأهمية</label>
                            <select
                                value={section}
                                onChange={e => setSection(e.target.value as any)}
                                className="w-full bg-dark-bg border border-white/10 rounded-xl p-3 focus:outline-none focus:border-primary-500"
                            >
                                <option value={SECTIONS.IMPORTANT}>مهم جداً</option>
                                <option value={SECTIONS.MEDIUM}>متوسط</option>
                                <option value={SECTIONS.LESS}>أقل أهمية</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm text-dark-muted mb-1">تذكير (اختياري)</label>
                            <input
                                type="time"
                                value={time}
                                onChange={e => setTime(e.target.value)}
                                className="w-full bg-dark-bg border border-white/10 rounded-xl p-3 focus:outline-none focus:border-primary-500"
                            />
                        </div>
                    </div>

                    <div className="flex gap-3 mt-6">
                        <button type="button" onClick={onClose} className="flex-1 p-3 rounded-xl bg-dark-bg hover:bg-white/5 transition">إلغاء</button>
                        <button type="submit" className="flex-1 p-3 rounded-xl bg-primary-600 hover:bg-primary-500 text-white font-bold transition">
                            {mode === 'add' ? 'إضافة' : 'حفظ التعديلات'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    )
}

function AddTaskModal(props: any) {
    return <TaskModal {...props} mode="add" />
}
