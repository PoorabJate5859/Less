/**
 * Card Skeleton Loader
 * Shows loading state for stat cards.
 */

const CardSkeleton = ({ count = 4 }) => {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: count }).map((_, i) => (
                <div
                    key={i}
                    className="bg-gray-800 rounded-xl p-6 animate-pulse"
                >
                    <div className="flex items-center justify-between mb-4">
                        <div className="w-12 h-12 bg-gray-700 rounded-lg" />
                        <div className="w-16 h-4 bg-gray-700 rounded" />
                    </div>
                    <div className="w-24 h-8 bg-gray-700 rounded mb-2" />
                    <div className="w-32 h-4 bg-gray-700/50 rounded" />
                </div>
            ))}
        </div>
    );
};

export default CardSkeleton;
