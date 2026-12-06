import FeedbackAlert from '@/components/shared/FeedbackAlert';

export default function FormError({ message }) {
  return <FeedbackAlert feedback={{ type: 'error', message }} />;
}
