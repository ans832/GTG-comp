export default function EmptyState({ title = 'No records found', description, action }) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg px-6 py-12 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <p className="text-sm font-semibold text-[#0F172A]">{title}</p>
      {description && <p className="text-xs text-[#64748B] mt-1">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
