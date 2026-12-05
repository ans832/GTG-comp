export default function Card({ title, actions, children, className = '', noPadding = false }) {
  return (
    <section
      className={`bg-white border border-[#E2E8F0] rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}
    >
      {(title || actions) && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F1F5F9]">
          {title && <h2 className="text-base font-bold text-[#0F172A]">{title}</h2>}
          {actions && <div className="flex items-center gap-2.5">{actions}</div>}
        </div>
      )}
      <div className={noPadding ? '' : 'p-6'}>{children}</div>
    </section>
  );
}
