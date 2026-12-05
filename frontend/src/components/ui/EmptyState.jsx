export default function EmptyState({ title = 'No records found', description, action }) {
  return (
    <div className="bg-white border border-[#d4d4d0] rounded-sm px-6 py-10 text-center">
      <p className="text-base font-semibold text-[#1a1a1a]">{title}</p>
      {description && <p className="text-sm text-[#555555] mt-1">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
