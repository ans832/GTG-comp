export default function Alert({ type = 'info', children, className = '' }) {
  const styles = {
    info: 'bg-[#eaf0f6] text-[#1f3a5f] border-[#b8cbe0]',
    success: 'bg-[#eaf4ec] text-[#1b5e20] border-[#b7d9bd]',
    warning: 'bg-[#fdf6e7] text-[#7a4f01] border-[#e6cf9b]',
    error: 'bg-[#fbeaea] text-[#8b1e1e] border-[#e4b4b4]',
  };

  return (
    <div className={`border rounded-sm px-3 py-2 text-sm ${styles[type] || styles.info} ${className}`}>
      {children}
    </div>
  );
}
