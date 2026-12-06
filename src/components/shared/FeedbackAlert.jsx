import {
  Alert,
  AlertDescription,
} from '@/components/ui/alert';

export default function FeedbackAlert({ feedback, className = '' }) {
  if (!feedback?.message) return null;

  const isError = feedback.type === 'error';

  return (
    <Alert
      variant={isError ? 'destructive' : 'default'}
      className={`${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      } ${className}`}
    >
      <AlertDescription
        className={isError ? 'text-rose-800' : 'text-emerald-800'}
      >
        {feedback.message}
      </AlertDescription>
    </Alert>
  );
}
