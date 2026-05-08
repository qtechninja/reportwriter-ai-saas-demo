import { FileText } from 'lucide-react';

export default function EmptyState({ icon: Icon = FileText, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center px-4">
      <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-base font-semibold text-gray-900 mb-1">{title}</h3>
      {message && <p className="text-sm text-gray-500 mb-5 max-w-xs leading-relaxed">{message}</p>}
      {action}
    </div>
  );
}
