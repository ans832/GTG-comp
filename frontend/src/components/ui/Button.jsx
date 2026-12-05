export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium border transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-md whitespace-nowrap';

  const variants = {
    primary:
      'bg-[#0F172A] text-white border-[#0F172A] hover:bg-[#1E293B] shadow-[0_1px_2px_rgba(15,23,42,0.08)]',
    secondary:
      'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#F8FAFC] hover:border-[#94A3B8] shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
    danger:
      'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] hover:bg-[#FEE2E2] hover:border-[#FCA5A5]',
    ghost: 'bg-transparent text-[#475569] border-transparent hover:bg-[#F1F5F9] hover:text-[#0F172A]',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs font-medium',
    md: 'px-4 py-2.5 text-sm font-semibold',
    lg: 'px-5 py-3 text-[15px] font-semibold',
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
