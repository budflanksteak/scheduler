import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, User, Mail, Phone, Building, Award } from 'lucide-react';
import { employeesApi, type Employee } from '../api/employees';
import { departmentsApi } from '../api/departments';
import { teamsApi } from '../api/teams';
import { qualificationsApi } from '../api/qualifications';
import { useUIStore } from '../stores/uiStore';
import { Modal } from '../components/ui/Modal';

export function EmployeesPage() {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);

  const employees = useQuery({
    queryKey: ['employees', search],
    queryFn: () => employeesApi.list({ search, pageSize: 100 }),
  });

  const deleteEmployee = useMutation({
    mutationFn: employeesApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      addToast({ type: 'success', message: 'Employee deactivated' });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Add Employee
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search employees..."
          className="input pl-10"
        />
      </div>

      <div className="card overflow-hidden">
        {employees.isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : employees.data?.data.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No employees found
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {employees.data?.data.map((employee) => (
              <div
                key={employee.id}
                className="p-4 hover:bg-gray-50 cursor-pointer"
                onClick={() => setEditingEmployee(employee)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary-100 flex items-center justify-center">
                      <User className="w-6 h-6 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {employee.firstName} {employee.lastName}
                      </h3>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Mail className="w-4 h-4" />
                          {employee.user.email}
                        </span>
                        {employee.team && (
                          <span className="flex items-center gap-1">
                            <Building className="w-4 h-4" />
                            {employee.team.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {employee.qualifications?.slice(0, 3).map((eq) => (
                      <span
                        key={eq.qualification.id}
                        className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700"
                        title={eq.qualification.name}
                      >
                        {eq.qualification.code}
                      </span>
                    ))}
                    {(employee.qualifications?.length ?? 0) > 3 && (
                      <span className="text-xs text-gray-500">
                        +{(employee.qualifications?.length ?? 0) - 3}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {(showForm || editingEmployee) && (
        <EmployeeFormModal
          employee={editingEmployee}
          onClose={() => {
            setShowForm(false);
            setEditingEmployee(null);
          }}
        />
      )}
    </div>
  );
}

function EmployeeFormModal({
  employee,
  onClose,
}: {
  employee: Employee | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const addToast = useUIStore((s) => s.addToast);
  const isEditing = !!employee;

  const [form, setForm] = useState({
    firstName: employee?.firstName ?? '',
    lastName: employee?.lastName ?? '',
    email: employee?.user.email ?? '',
    phone: employee?.phone ?? '',
    teamId: employee?.team?.id ?? '',
    qualificationIds: employee?.qualifications?.map((q) => q.qualification.id) ?? [],
  });

  const departments = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.list({ pageSize: 100 }),
  });

  const teams = useQuery({
    queryKey: ['teams'],
    queryFn: () => teamsApi.list(),
  });

  const qualifications = useQuery({
    queryKey: ['qualifications'],
    queryFn: () => qualificationsApi.list({ pageSize: 100 }),
  });

  const createEmployee = useMutation({
    mutationFn: employeesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      addToast({ type: 'success', message: 'Employee created' });
      onClose();
    },
    onError: () => {
      addToast({ type: 'error', message: 'Failed to create employee' });
    },
  });

  const updateEmployee = useMutation({
    mutationFn: ({ id, data }: { id: string; data: typeof form }) =>
      employeesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] });
      addToast({ type: 'success', message: 'Employee updated' });
      onClose();
    },
    onError: () => {
      addToast({ type: 'error', message: 'Failed to update employee' });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      updateEmployee.mutate({ id: employee.id, data: form });
    } else {
      createEmployee.mutate(form);
    }
  };

  const toggleQualification = (id: string) => {
    setForm((f) => ({
      ...f,
      qualificationIds: f.qualificationIds.includes(id)
        ? f.qualificationIds.filter((q) => q !== id)
        : [...f.qualificationIds, id],
    }));
  };

  return (
    <Modal onClose={onClose} title={isEditing ? 'Edit Employee' : 'Add Employee'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">First Name</label>
            <input
              type="text"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Last Name</label>
            <input
              type="text"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              className="input"
              required
            />
          </div>
        </div>

        <div>
          <label className="label">Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="input"
            required
            disabled={isEditing}
          />
        </div>

        <div>
          <label className="label">Phone</label>
          <input
            type="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="input"
          />
        </div>

        <div>
          <label className="label">Team</label>
          <select
            value={form.teamId}
            onChange={(e) => setForm({ ...form, teamId: e.target.value })}
            className="input"
          >
            <option value="">No team</option>
            {teams.data?.data.map((team) => (
              <option key={team.id} value={team.id}>
                {team.department.name} - {team.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Qualifications</label>
          <div className="flex flex-wrap gap-2 mt-2">
            {qualifications.data?.data.map((qual) => (
              <button
                key={qual.id}
                type="button"
                onClick={() => toggleQualification(qual.id)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  form.qualificationIds.includes(qual.id)
                    ? 'bg-primary-100 text-primary-700 border-2 border-primary-500'
                    : 'bg-gray-100 text-gray-700 border-2 border-transparent hover:bg-gray-200'
                }`}
              >
                {qual.code}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button
            type="submit"
            disabled={createEmployee.isPending || updateEmployee.isPending}
            className="btn-primary"
          >
            {isEditing ? 'Save Changes' : 'Create Employee'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
