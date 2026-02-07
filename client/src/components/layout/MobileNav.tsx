import { NavLink } from 'react-router-dom';
import {
  Calendar,
  Users,
  Briefcase,
  CalendarClock,
  LayoutDashboard,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { Role } from '@worker-scheduler/shared';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Home', roles: [Role.ADMIN, Role.EMPLOYEE] },
  { to: '/schedule', icon: Calendar, label: 'Schedule', roles: [Role.ADMIN, Role.EMPLOYEE] },
  { to: '/my-schedule', icon: CalendarClock, label: 'My', roles: [Role.EMPLOYEE] },
  { to: '/employees', icon: Users, label: 'Staff', roles: [Role.ADMIN] },
  { to: '/jobs', icon: Briefcase, label: 'Jobs', roles: [Role.ADMIN] },
];

export function MobileNav() {
  const user = useAuthStore((s) => s.user);

  const filteredItems = navItems.filter(
    (item) => user && item.roles.includes(user.role as Role)
  );

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 safe-area-pb">
      <div className="flex items-center justify-around h-16">
        {filteredItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 h-full text-xs transition-colors ${
                isActive
                  ? 'text-primary-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`
            }
          >
            <item.icon className="w-5 h-5 mb-1" />
            {item.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
