import { Loader2 } from 'lucide-react';

export default function Button({
  children,
  variant = 'primary',
  loading = false,
  size = 'md',
  className = '',
  ...props
}) {
  const base = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    danger: 'btn-danger',
  }[variant] || 'btn-primary';

  const sizes = {
    sm: 'text-xs px-3 py-1.5',
    md: '',
    lg: 'text-base px-6 py-3',
  }[size] || '';

  return (
    <button
      className={`${base} ${sizes} ${loading ? 'opacity-70 cursor-not-allowed' : ''} inline-flex items-center justify-center ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin mr-2 flex-shrink-0" />}
      {children}
    </button>
  );
}
