/**
 * ConfirmModal Component
 * Reusable confirmation dialog for destructive actions.
 * Replaces native window.confirm() with styled, accessible modal.
 */

import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmModal = ({
    isOpen,
    onClose,
    onConfirm,
    title = 'Confirm Action',
    message = 'Are you sure you want to proceed?',
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    variant = 'danger', // 'danger' | 'warning' | 'primary'
    isLoading = false
}) => {
    const modalRef = useRef(null);
    const confirmButtonRef = useRef(null);

    // Focus trap and ESC key handling
    useEffect(() => {
        if (!isOpen) return;

        // Focus the modal when opened
        const previousActiveElement = document.activeElement;
        confirmButtonRef.current?.focus();

        // NO ESC close per enforcement rules - only buttons close
        const handleKeyDown = (e) => {
            // Focus trap only
            if (e.key === 'Tab') {
                const focusableElements = modalRef.current?.querySelectorAll(
                    'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                );
                if (focusableElements && focusableElements.length > 0) {
                    const firstElement = focusableElements[0];
                    const lastElement = focusableElements[focusableElements.length - 1];

                    if (e.shiftKey && document.activeElement === firstElement) {
                        e.preventDefault();
                        lastElement.focus();
                    } else if (!e.shiftKey && document.activeElement === lastElement) {
                        e.preventDefault();
                        firstElement.focus();
                    }
                }
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        // Prevent body scroll
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = '';
            // Restore focus to triggering element
            previousActiveElement?.focus();
        };
    }, [isOpen, isLoading, onClose]);

    if (!isOpen) return null;

    const variantStyles = {
        danger: {
            icon: 'text-red-500',
            button: 'bg-red-600 hover:bg-red-700 disabled:bg-red-400'
        },
        warning: {
            icon: 'text-yellow-500',
            button: 'bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-400'
        },
        primary: {
            icon: 'text-blue-500',
            button: 'bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400'
        }
    };

    const styles = variantStyles[variant] || variantStyles.danger;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/50 z-40"
                aria-hidden="true"
            />

            {/* Modal */}
            <div
                className="fixed inset-0 flex items-center justify-center z-50 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-modal-title"
            >
                <div
                    ref={modalRef}
                    className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full shadow-xl"
                >
                    {/* Header */}
                    <div className="flex items-start gap-4 mb-4">
                        <div className={`p-2 rounded-full bg-red-50 dark:bg-red-500/10 ${styles.icon}`}>
                            <AlertTriangle className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                            <h3
                                id="confirm-modal-title"
                                className="text-lg font-semibold text-gray-900 dark:text-white"
                            >
                                {title}
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mt-1">
                                {message}
                            </p>
                        </div>
                        {!isLoading && (
                            <button
                                onClick={onClose}
                                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded"
                                aria-label="Close dialog"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 mt-6">
                        <button
                            onClick={onClose}
                            disabled={isLoading}
                            className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg font-medium hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
                        >
                            {cancelLabel}
                        </button>
                        <button
                            ref={confirmButtonRef}
                            onClick={onConfirm}
                            disabled={isLoading}
                            className={`flex-1 px-4 py-2 text-white rounded-lg font-medium transition-colors ${styles.button}`}
                        >
                            {isLoading ? 'Please wait...' : confirmLabel}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
};

export default ConfirmModal;
