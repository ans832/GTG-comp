export default function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center py-10 text-sm text-[#555555] gap-2">
      <span className="inline-block w-4 h-4 border-2 border-[#c8c8c2] border-t-[#1f3a5f] rounded-full animate-spin" />
      <span>{label}</span>
    </div>
  );
}
