import React, { useEffect } from 'react';
import { seedDatabase } from './db/db';
import { checkDailyReset } from './services/DailyResetService';
import { useSmartNotifications } from './services/NotificationHook';
import { BrowserRouter as Router, Routes, Route, NavLink } from 'react-router-dom';
import { LayoutDashboard, Calendar, BookOpen, Settings } from 'lucide-react';
import DailyBoard from './features/daily/DailyBoard';
import WeekView from './features/weekly/WeekView';
import BooksView from './features/books/BooksView';
import SettingsView from './features/settings/SettingsView';

function App() {
    useSmartNotifications();

    useEffect(() => {
        const init = async () => {
            await seedDatabase();
            await checkDailyReset();
        };
        init();
    }, []);

    return (
        <Router>
            <div className="min-h-screen bg-dark-bg text-dark-text pb-20 md:pb-0 md:pr-20">
                {/* Desktop Sidebar / Mobile Bottom Nav */}
                <nav className="fixed bottom-0 md:top-0 md:right-0 w-full md:w-20 md:h-screen bg-dark-surface border-t md:border-t-0 md:border-l border-white/10 z-50 flex md:flex-col justify-around md:justify-start md:pt-10 items-center h-16 md:space-y-8">
                    <NavItem to="/" icon={<LayoutDashboard size={24} />} label="يومي" />
                    <NavItem to="/week" icon={<Calendar size={24} />} label="أسبوعي" />
                    <NavItem to="/books" icon={<BookOpen size={24} />} label="قراءة" />
                    <NavItem to="/settings" icon={<Settings size={24} />} label="إعدادات" />
                </nav>

                <main className="p-4 md:p-8 max-w-4xl mx-auto min-h-screen">
                    <Routes>
                        <Route path="/" element={<DailyBoard />} />
                        <Route path="/week" element={<WeekView />} />
                        <Route path="/books" element={<BooksView />} />
                        <Route path="/settings" element={<SettingsView />} />
                    </Routes>
                </main>
            </div>
        </Router>
    );
}

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
    return (
        <NavLink
            to={to}
            className={({ isActive }) =>
                `flex flex-col items-center justify-center p-2 rounded-xl transition-all ${isActive ? 'text-primary-500 bg-primary-500/10' : 'text-dark-muted hover:text-white hover:bg-white/5'
                }`
            }
        >
            {icon}
            <span className="text-[10px] mt-1 font-medium">{label}</span>
        </NavLink>
    );
}

export default App;
