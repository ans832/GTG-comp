import { forwardRef } from 'react';

const Select = forwardRef(function Select(
  { label, error, id, options = [], children, className = '', required = false, ...props },
  ref
) {
  const selectId = id || props.name;
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-[#1a1a1a]">
          {label}
          {required && <span className="text-[#8b1e1e] ml-0.5">*</span>}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={`w-full bg-white border border-[#c8c8c2] rounded-sm px-2.5 py-1.5 text-sm text-[#1a1a1a] focus:outline-none focus:border-[#1f3a5f] disabled:bg-[#f2f2ef] ${
          error ? 'border-[#8b1e1e]' : ''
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
      {error && <span className="text-xs text-[#8b1e1e]">{error}</span>}
    </div>
  );
});

export default Select;
