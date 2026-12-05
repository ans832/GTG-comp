import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  { label, error, id, className = '', required = false, ...props },
  ref
) {
  const inputId = id || props.name;
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-[#1a1a1a]">
          {label}
          {required && <span className="text-[#8b1e1e] ml-0.5">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`w-full bg-white border border-[#c8c8c2] rounded-sm px-2.5 py-1.5 text-sm text-[#1a1a1a] placeholder:text-[#888882] focus:outline-none focus:border-[#1f3a5f] disabled:bg-[#f2f2ef] ${
          error ? 'border-[#8b1e1e]' : ''
        } ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-[#8b1e1e]">{error}</span>}
    </div>
  );
});

export default Input;
