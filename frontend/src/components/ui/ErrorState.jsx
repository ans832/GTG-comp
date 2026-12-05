import Button from './Button';

export default function ErrorState({ message = 'Failed to load data.', onRetry }) {
  return (
    <div className="bg-[#fbeaea] border border-[#e4b4b4] rounded-sm px-5 py-6 text-center">
      <p className="text-sm font-medium text-[#8b1e1e]">{message}</p>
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
