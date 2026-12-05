import { forwardRef } from 'react';

const Select = forwardRef(function Select(
  { label, error, id, options = [], children, className = '', required = false, ...props },
  ref
) {
  const selectId = id || props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-xs font-medium text-[#334155]">
          {label}
          {required && <span className="text-[#B91C1C] ml-0.5">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={`w-full bg-white border border-[#CBD5E1] rounded-md px-3 py-2 text-sm text-[#0F172A] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]/15 focus:border-[#1E3A8A] disabled:bg-[#F1F5F9] ${
          error ? 'border-[#EF4444]' : ''
        } ${className}`}
        {...props}
      >
        {children ||
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
      </select>
      {error && <span className="text-xs text-[#B91C1C]">{error}</span>}
    </div>
  );
});

export default Select;
