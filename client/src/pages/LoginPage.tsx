import { LoginForm } from '../components/auth/LoginForm';

export function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Worker Scheduler</h1>
          <p className="text-gray-600 mt-2">Sign in to your account</p>
        </div>

        <div className="card p-8">
          <LoginForm />
        </div>

        <p className="text-center text-sm text-gray-500 mt-6">
          Default admin: admin@scheduler.local / admin123
        </p>
      </div>
    </div>
  );
}
