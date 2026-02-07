import { User, X } from 'lucide-react';
import type { ScheduleAssignment } from '@worker-scheduler/shared';
import { useDeleteAssignment } from '../../hooks/useSchedule';
import { useAuthStore } from '../../stores/authStore';
import { Role } from '@worker-scheduler/shared';

interface AssignmentCardProps {
  assignment: ScheduleAssignment;
  jobColor: string;
  variant?: 'full' | 'compact';
}

export function AssignmentCard({
  assignment,
  jobColor,
  variant = 'full',
}: AssignmentCardProps) {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === Role.ADMIN;
  const deleteAssignment = useDeleteAssignment();

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Remove this assignment?')) {
      deleteAssignment.mutate(assignment.id);
    }
  };

  if (variant === 'compact') {
    return (
      <div
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: jobColor }}
        title={assignment.employeeName}
      />
    );
  }

  return (
    <div
      className="flex items-center justify-between p-2 rounded-lg border border-gray-200 bg-white group"
    >
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
          <User className="w-4 h-4 text-gray-500" />
        </div>
        <span className="text-sm font-medium text-gray-900 truncate">
          {assignment.employeeName}
        </span>
      </div>

      {isAdmin && (
        <button
          onClick={handleDelete}
          disabled={deleteAssignment.isPending}
          className="opacity-0 group-hover:opacity-100 p-1 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
