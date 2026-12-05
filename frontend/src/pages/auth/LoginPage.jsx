import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['', 'admin', 'worker']).optional(),
});

export default function LoginPage() {
  const { user, isAuthenticated, login, isLoggingIn } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
      role: '',
    },
  });

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === 'admin' ? '/admin' : '/worker', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const payload = {
        username: values.username,
        password: values.password,
      };
      if (values.role) {
        payload.role = values.role;
      }
      const loggedInUser = await login(payload);
      toast.success(`Welcome, ${loggedInUser.name}`);
      navigate(loggedInUser.role === 'admin' ? '/admin' : '/worker', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Invalid username or password.'));
    }
  };

  return (
    <div className="min-h-screen bg-[#f8f8f6] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#c8c8c2] rounded-sm">
        <div className="px-6 py-4 border-b border-[#d4d4d0] bg-[#fafaf8]">
          <h1 className="text-xl font-bold text-[#1f3a5f]">Business Management System</h1>
          <p className="text-sm text-[#555555] mt-0.5">Sign in to your account</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 flex flex-col gap-4" noValidate>
          {serverError && <Alert type="error">{serverError}</Alert>}

          <Input
            label="Username"
            name="username"
            autoComplete="username"
            required
            placeholder="Enter your username"
            error={errors.username?.message}
            {...register('username')}
          />

          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register('password')}
          />

          <Select
            label="Account Type (Optional)"
            name="role"
            error={errors.role?.message}
            options={[
              { value: '', label: 'Auto-detect' },
              { value: 'admin', label: 'Admin' },
              { value: 'worker', label: 'Worker' },
            ]}
            {...register('role')}
          />

          <Button type="submit" size="lg" disabled={isLoggingIn} className="w-full mt-1">
            {isLoggingIn ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>
      </div>
    </div>
  );
}
