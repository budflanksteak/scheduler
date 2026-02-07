import { NavLink } from 'react-router-dom';
import {
  Calendar,
  Users,
  Briefcase,
  CalendarClock,
  LayoutDashboard,
  Wand2,
  ChevronLeft,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useUIStore } from '../../stores/uiStore';
import { Role } from '@worker-scheduler/shared';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: [Role.ADMIN, Role.EMPLOYEE] },
  { to: '/schedule', icon: Calendar, label: 'Schedule', roles: [Role.ADMIN, Role.EMPLOYEE] },
  { to: '/my-schedule', icon: CalendarClock, label: 'My Schedule', roles: [Role.EMPLOYEE] },
  { to: '/employees', icon: Users, label: 'Employees', roles: [Role.ADMIN] },
  { to: '/jobs', icon: Briefcase, label: 'Jobs', roles: [Role.ADMIN] },
  { to: '/auto-schedule', icon: Wand2, label: 'Auto Schedule', roles: [Role.ADMIN] },
];

export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const { sidebarOpen, toggleSidebar } = useUIStore();

  const filteredItems = navItems.filter(
    (item) => user && item.roles.includes(user.role as Role)
  );

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
        <h1 className="text-xl font-bold text-primary-600">Worker Scheduler</h1>
        <button
          onClick={toggleSidebar}
          className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
      </div>

      <nav className="p-4 space-y-1">
        {filteredItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
