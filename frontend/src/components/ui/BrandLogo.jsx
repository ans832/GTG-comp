export default function BrandLogo({ size = 'md' }) {
  const iconSize = size === 'lg' ? 'w-10 h-10' : 'w-9 h-9';
  const textSize = size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} rounded-lg bg-[#1D4ED8] flex items-center justify-center shadow-[0_1px_2px_rgba(29,78,216,0.25)] shrink-0`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none">
          <path
            d="M4 7.5A3.5 3.5 0 0 1 7.5 4H12v3H7.5a.5.5 0 0 0-.5.5v9a.5.5 0 0 0 .5.5H11v-4.5H9v-3h5V20H7.5A3.5 3.5 0 0 1 4 16.5v-9Z"
            fill="currentColor"
          />
          <path d="M15 4h5v3h-2v13h-3V4Z" fill="#BFDBFE" />
        </svg>
      </div>
      <span className={`${textSize} font-extrabold tracking-tight text-[#1D4ED8] leading-none`}>
        GTG&amp;COMP
      </span>
    </div>
  );
}
