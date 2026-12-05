import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  { label, error, id, className = '', required = false, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-[#334155]">
          {label}
          {required && <span className="text-[#B91C1C] ml-0.5">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`w-full bg-white border border-[#CBD5E1] rounded-md px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15 focus:border-[#1E3A8A] disabled:bg-[#F1F5F9] disabled:text-[#64748B] ${
          error ? 'border-[#EF4444] focus:border-[#EF4444] focus:ring-[#EF4444]/15' : ''
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-[#B91C1C]">{error}</span>}
    </div>
  );
});

export default Input;
