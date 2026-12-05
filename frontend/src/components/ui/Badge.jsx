const TONES = {
  neutral: 'bg-[#f0f0ec] text-[#333330] border-[#d4d4d0]',
  success: 'bg-[#eaf4ec] text-[#1b5e20] border-[#b7d9bd]',
  warning: 'bg-[#fdf6e7] text-[#7a4f01] border-[#e6cf9b]',
  danger: 'bg-[#fbeaea] text-[#8b1e1e] border-[#e4b4b4]',
  info: 'bg-[#eaf0f6] text-[#1f3a5f] border-[#b8cbe0]',
};

export default function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-block px-2 py-0.5 text-xs font-medium border rounded-sm whitespace-nowrap ${
        TONES[tone] || TONES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
