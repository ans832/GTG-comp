export default function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center py-12 text-sm text-[#64748B] gap-2.5">
      <span className="inline-block w-4 h-4 border-2 border-[#E2E8F0] border-t-[#1E3A8A] rounded-full animate-spin" />
      <span>{label}</span>
    </div>
  );
}
