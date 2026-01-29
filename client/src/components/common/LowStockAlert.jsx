/**
 * LowStockAlert Component
 * Displays low stock warning with count.
 */

import { useState, useEffect } from 'react';
import { AlertTriangle, ChevronRight } from 'lucide-react';
import { getLowStockAlerts } from '@/api/stock.api';

const LowStockAlert = ({ warehouseId = null, threshold = 10, onClick = null }) => {
    const [count, setCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLowStock = async () => {
            try {
                setLoading(true);
                const params = { threshold };
                if (warehouseId) params.warehouseId = warehouseId;

                const response = await getLowStockAlerts(params);
                setCount(response?.data?.length || 0);
            } catch (error) {
                console.error('Failed to fetch low stock:', error);
                setCount(0);
            } finally {
                setLoading(false);
            }
        };

        fetchLowStock();
    }, [warehouseId, threshold]);

    if (loading) {
        return (
            <div className="animate-pulse bg-gray-200 dark:bg-gray-700 rounded-lg h-12 w-48" />
        );
    }

    if (count === 0) return null;

    return (
        <button
            onClick={onClick}
            className="flex items-center gap-3 px-4 py-2 bg-red-500/10 dark:bg-red-500/20 border border-red-500/30 rounded-lg hover:bg-red-500/20 dark:hover:bg-red-500/30 transition-colors"
        >
            <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400" />
            <span className="text-red-600 dark:text-red-400 font-medium">
                {count} item{count !== 1 ? 's' : ''} low on stock
            </span>
            {onClick && <ChevronRight className="w-4 h-4 text-red-500 dark:text-red-400" />}
        </button>
    );
};

export default LowStockAlert;
