import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../api/client';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import BrandLogo from '../../components/ui/BrandLogo';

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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Brand & Jeans Showcase Panel */}
      <div className="lg:w-[56%] bg-white border-b lg:border-b-0 lg:border-r border-[#E2E8F0] px-6 sm:px-10 lg:px-14 py-8 lg:py-12 flex flex-col justify-between">
        <div className="max-w-2xl mx-auto lg:mx-0 w-full">
          <BrandLogo size="lg" />

          <div className="mt-7">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1D4ED8] bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-1 rounded-full">
              Denim Manufacturing &amp; Wholesale
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] tracking-tight mt-4 leading-tight">
              Welcome to GTG&amp;COMP
            </h1>
            <p className="text-base sm:text-lg text-[#475569] mt-2 leading-relaxed">
              One of the best jeans manufacturers and suppliers — crafting quality denim,
              precision stitching, and reliable wholesale dispatch.
            </p>
          </div>

          {/* Curated Jeans & Manufacturing Photo Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
            <div className="group bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src="/images/denim-stacks.jpg"
                  alt="Neatly folded denim jeans washes"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="px-3.5 py-2.5">
                <p className="text-xs font-semibold text-[#0F172A]">Premium Denim Washes</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">Finished jeans collection</p>
              </div>
            </div>

            <div className="group bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src="/images/denim-manufacturing.jpg"
                  alt="Industrial denim stitching workshop"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="px-3.5 py-2.5">
                <p className="text-xs font-semibold text-[#0F172A]">Precision Stitching</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">In-house jeans production</p>
              </div>
            </div>

            <div className="group bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="aspect-[4/3] overflow-hidden">
                <img
                  src="/images/denim-supply.jpg"
                  alt="Denim fabric rolls and wholesale dispatch"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="px-3.5 py-2.5">
                <p className="text-xs font-semibold text-[#0F172A]">Wholesale Supply</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">Fabric rolls &amp; B2B dispatch</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-7 pt-6 border-t border-[#F1F5F9] text-xs text-[#475569]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span>Worker Attendance &amp; Payroll</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span>Party &amp; Goods Ledger</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              <span>Role-Based Access Control</span>
            </div>
          </div>
        </div>

        <p className="hidden lg:block text-xs text-[#94A3B8] mt-8">
          © {new Date().getFullYear()} GTG&amp;COMP · Business Management System
        </p>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-xl shadow-[0_8px_30px_rgba(15,23,42,0.06)] overflow-hidden">
          <div className="px-7 py-6 border-b border-[#F1F5F9] bg-[#F8FAFC]/70">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              <Lock className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Secure Portal</span>
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">Sign in to your account</h2>
            <p className="text-xs text-[#64748B] mt-1">
              Enter your Admin or Worker credentials to continue
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-7 flex flex-col gap-4" noValidate>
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

            <Button type="submit" size="lg" disabled={isLoggingIn} className="w-full mt-2">
              {isLoggingIn ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
