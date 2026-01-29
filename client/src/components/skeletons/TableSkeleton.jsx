/**
 * Table Skeleton Loader
 * Shows loading state for tables.
 */

const TableSkeleton = ({ rows = 5, cols = 4 }) => {
    return (
        <div className="animate-pulse">
            {/* Header */}
            <div className="flex gap-4 p-4 bg-gray-800 border-b border-gray-700">
                {Array.from({ length: cols }).map((_, i) => (
                    <div key={i} className="flex-1 h-4 bg-gray-700 rounded" />
                ))}
            </div>

            {/* Rows */}
            {Array.from({ length: rows }).map((_, rowIndex) => (
                <div
                    key={rowIndex}
                    className="flex gap-4 p-4 border-b border-gray-700/50"
                >
                    {Array.from({ length: cols }).map((_, colIndex) => (
                        <div
                            key={colIndex}
                            className="flex-1 h-4 bg-gray-700/50 rounded"
                            style={{ width: `${60 + Math.random() * 40}%` }}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};

export default TableSkeleton;
