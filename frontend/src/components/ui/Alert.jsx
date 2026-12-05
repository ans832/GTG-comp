export default function Alert({ type = 'info', children, className = '' }) {
  const styles = {
    info: 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE]',
    success: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    warning: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    error: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  };

  return (
    <div
      className={`border rounded-md px-3.5 py-2.5 text-sm ${styles[type] || styles.info} ${className}`}
    >
      {children}
    </div>
  );
}
