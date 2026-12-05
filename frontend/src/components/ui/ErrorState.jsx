import Button from './Button';

export default function ErrorState({ message = 'Failed to load data.', onRetry }) {
  return (
    <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-5 py-6 text-center">
      <p className="text-sm font-medium text-[#B91C1C]">{message}</p>
      {onRetry && (
        <div className="mt-3">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}
