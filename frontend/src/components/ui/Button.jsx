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
    'inline-flex items-center justify-center gap-1.5 font-medium border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed rounded-sm';

  const variants = {
    primary: 'bg-[#1f3a5f] text-white border-[#1f3a5f] hover:bg-[#162b47]',
    secondary: 'bg-white text-[#1a1a1a] border-[#c8c8c2] hover:bg-[#f2f2ef]',
    danger: 'bg-[#8b1e1e] text-white border-[#8b1e1e] hover:bg-[#6f1616]',
    ghost: 'bg-transparent text-[#1a1a1a] border-transparent hover:bg-[#eeeeea]',
  };

  const sizes = {
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3.5 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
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
