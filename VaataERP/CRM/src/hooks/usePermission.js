import { useMemo } from 'react';

/**
 * Custom hook to check module-wise permissions
 * Safely reads user data from localStorage and returns permission flags
 * 
 * @param {string} moduleName - Name of the module to check permissions for
 * @returns {Object} - { canCreate, canRead, canUpdate, canDelete }
 * 
 * @example
 * const { canCreate, canUpdate, canDelete } = usePermission('employees');
 * <button disabled={!canCreate}>Add New</button>
 */
const usePermission = (moduleName) => {
    const permissions = useMemo(() => {
        // Default permissions (all false)
        const defaultPermissions = {
            canCreate: false,
            canRead: false,
            canUpdate: false,
            canDelete: false,
        };

        // Return early if no module name provided
        if (!moduleName || typeof moduleName !== 'string') {
            console.warn('usePermission: moduleName is required');
            return defaultPermissions;
        }

        try {
            // Safely read user data from localStorage
            const rawUserData = localStorage.getItem('user') || localStorage.getItem('data');

            if (!rawUserData) {
                console.warn('usePermission: No user data found in localStorage');
                return defaultPermissions;
            }

            const userData = JSON.parse(rawUserData);

            // Check if user is Super Admin (full access)
            const userRole = (userData?.role || '').toString().toLowerCase().trim();
            const isSuperAdmin = userRole === 'super admin' || userRole === 'superadmin' || userRole === 'sa';

            if (isSuperAdmin) {
                return {
                    canCreate: true,
                    canRead: true,
                    canUpdate: true,
                    canDelete: true,
                };
            }

            // Get module_permissions array
            const modulePermissions = userData?.module_permissions;

            if (!Array.isArray(modulePermissions)) {
                console.warn('usePermission: module_permissions is not an array or is missing');
                return defaultPermissions;
            }

            // Find permission for the specific module (case-insensitive)
            const normalizedModuleName = moduleName.toLowerCase().trim();
            const permission = modulePermissions.find(
                (p) => p?.module?.toLowerCase().trim() === normalizedModuleName
            );

            if (!permission) {
                console.warn(`usePermission: No permissions found for module "${moduleName}"`);
                return defaultPermissions;
            }

            // Return permission flags (convert to boolean)
            return {
                canCreate: Number(permission.can_create) === 1,
                canRead: Number(permission.can_read) === 1,
                canUpdate: Number(permission.can_update) === 1,
                canDelete: Number(permission.can_delete) === 1,
            };
        } catch (error) {
            console.error('usePermission: Error reading permissions from localStorage', error);
            return defaultPermissions;
        }
    }, [moduleName]);

    return permissions;
};

export default usePermission;
