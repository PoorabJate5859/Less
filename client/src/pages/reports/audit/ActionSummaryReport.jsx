/**
 * ActionSummaryReport
 * Action-wise counts (Admin only).
 */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getActionCounts } from '@/api/report.api';
import { useAuth } from '@/context/AuthContext';
import TableSkeleton from '@/components/skeletons/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import {
    ArrowLeft,
    Activity,
    Calendar,
    ShieldAlert,
    Zap
} from 'lucide-react';

const ActionSummaryReport = () => {
    const { isAdmin } = useAuth();

    // Default: last 7 days
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        return d.toISOString().split('T')[0];
    });
    const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

    // Fetch action counts
    const { data, isLoading, error } = useQuery({
        queryKey: ['action-counts', startDate, endDate],
        queryFn: () => getActionCounts({ startDate, endDate }),
        staleTime: 60 * 1000,
        enabled: isAdmin
    });

    const actions = data?.data || [];
    const totalActions = actions.reduce((sum, a) => sum + (a.count || 0), 0);

    // Action colors
    const actionColors = {
        CREATE: 'bg-green-500',
        UPDATE: 'bg-blue-500',
        DELETE: 'bg-red-500',
        SALE: 'bg-purple-500',
        PURCHASE: 'bg-orange-500',
        RETURN: 'bg-yellow-500',
        LOGIN: 'bg-cyan-500',
        LOGOUT: 'bg-gray-500',
        default: 'bg-indigo-500'
    };

    // Admin check
    if (!isAdmin) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
                <ShieldAlert className="w-16 h-16 text-red-500 mb-4" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Access Denied</h2>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                    Action summary report is only available to administrators.
                </p>
                <Link to="/reports" className="text-blue-600 hover:underline">
                    Back to Reports
                </Link>
            </div>
        );
    }

    return (
        <div>
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mb-4">
                <Link to="/reports" className="hover:text-gray-700 dark:hover:text-gray-200">Reports</Link>
                <span>/</span>
                <span>Action Summary</span>
            </div>

            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
                <Link
                    to="/reports"
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Zap className="w-6 h-6 text-red-600" />
                        Action Summary
                        <span className="ml-2 px-2 py-1 bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 text-xs font-medium rounded">
                            Admin Only
                        </span>
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                        System-wide action counts
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700/50 mb-6 flex flex-wrap gap-4">
                <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    />
                    <span className="text-gray-400">to</span>
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                    />
                </div>
            </div>

            {/* Total Summary */}
            <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-xl p-6 mb-6 text-white">
                <p className="text-red-100 mb-1">Total Actions</p>
                <p className="text-4xl font-bold">{totalActions.toLocaleString()}</p>
                <p className="text-red-200 text-sm mt-2">
                    {actions.length} action types • {startDate} to {endDate}
                </p>
            </div>

            {/* Content */}
            {isLoading ? (
                <TableSkeleton rows={8} />
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-xl p-6 text-center text-red-600 dark:text-red-400">
                    Failed to load report
                </div>
            ) : actions.length === 0 ? (
                <EmptyState
                    icon={Activity}
                    title="No Actions"
                    message="No actions recorded for this period."
                />
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {actions.map((action, idx) => {
                        const colorClass = actionColors[action._id] || actionColors.default;
                        const percentage = totalActions > 0 ? ((action.count / totalActions) * 100).toFixed(1) : 0;

                        return (
                            <div
                                key={action._id || idx}
                                className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700/50 p-4"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-3 h-3 rounded-full ${colorClass}`} />
                                        <span className="font-medium text-gray-900 dark:text-white">
                                            {action._id || action.action || 'Unknown'}
                                        </span>
                                    </div>
                                    <span className="text-sm text-gray-500">{percentage}%</span>
                                </div>
                                <p className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                                    {(action.count || 0).toLocaleString()}
                                </p>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                    <div
                                        className={`h-2 rounded-full ${colorClass}`}
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ActionSummaryReport;
