export default function Badge({ children, variant = 'primary', className = '' }) {
  const classes = {
    primary: 'badge-primary',
    success: 'badge-success',
    warning: 'badge-warning',
    danger: 'badge-danger',
  };
  return (
    <span className={`${classes[variant] || 'badge-primary'} ${className}`}>
      {children}
    </span>
  );
}
