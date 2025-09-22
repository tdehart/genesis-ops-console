import { cn } from '../../lib/utils';

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  text?: string;
}

const sizeClasses = {
  sm: 'h-4 w-4',
  md: 'h-8 w-8',
  lg: 'h-12 w-12',
};

export function LoadingSpinner({
  size = 'md',
  className,
  text,
}: LoadingSpinnerProps) {
  return (
    <div className='flex flex-col items-center justify-center gap-3'>
      <div
        className={cn(
          'animate-spin rounded-full border-b-2 border-primary-500',
          sizeClasses[size],
          className
        )}
      />
      {text && (
        <p className='text-sm text-gray-600 dark:text-gray-400'>{text}</p>
      )}
    </div>
  );
}
