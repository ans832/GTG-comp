export default function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`bg-white border border-[#d4d4d0] rounded-sm ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e6e6e2] bg-[#fafaf8]">
          {title && <h2 className="text-base font-semibold text-[#1a1a1a]">{title}</h2>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}
