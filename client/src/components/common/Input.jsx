/**
 * Common Input Component
 * Reusable input with label, error state, and icons.
 */

const Input = ({
    label,
    error,
    icon: Icon,
    className = '',
    ...props
}) => {
    return (
        <div className={className}>
            {label && (
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {label}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                        <Icon className="w-5 h-5" />
                    </div>
                )}
                <input
                    className={`
            w-full px-4 py-3 bg-gray-50 dark:bg-gray-700/50 border rounded-lg text-gray-900 dark:text-white
            placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500
            focus:border-transparent transition-all
            ${Icon ? 'pl-11' : ''}
            ${error ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}
          `}
                    {...props}
                />
            </div>
            {error && (
                <p className="mt-1 text-sm text-red-500 dark:text-red-400">{error}</p>
            )}
        </div>
    );
};

export default Input;
