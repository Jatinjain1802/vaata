/**
 * Permission Debugging Utilities
 * 
 * Use these helper functions in browser console to test and debug permissions
 */

/**
 * Set Super Admin permissions in localStorage
 * Usage: Copy and paste this function in browser console, then call setSuperAdmin()
 */
function setSuperAdmin() {
    const superAdminData = {
        role: 'Super Admin',
        name: 'Test Super Admin',
        email: 'admin@test.com',
        module_permissions: []
    };

    localStorage.setItem('data', JSON.stringify(superAdminData));
    return superAdminData;
}

/**
 * Set Manager permissions with specific module access
 */
function setManagerPermissions() {
    const managerData = {
        role: 'Manager',
        name: 'Test Manager',
        email: 'manager@test.com',
        module_permissions: [
            {
                module: 'employees',
                can_create: 1,
                can_read: 1,
                can_update: 1,
                can_delete: 0  // Cannot delete employees
            },
            {
                module: 'vehicles',
                can_create: 1,
                can_read: 1,
                can_update: 1,
                can_delete: 1
            },
            {
                module: 'customers',
                can_create: 1,
                can_read: 1,
                can_update: 0,  // Cannot update customers
                can_delete: 0
            }
        ]
    };

    localStorage.setItem('data', JSON.stringify(managerData));
    return managerData;
}

/**
 * Set Viewer permissions (read-only)
 */
function setViewerPermissions() {
    const viewerData = {
        role: 'Viewer',
        name: 'Test Viewer',
        email: 'viewer@test.com',
        module_permissions: [
            {
                module: 'employees',
                can_create: 0,
                can_read: 1,
                can_update: 0,
                can_delete: 0
            },
            {
                module: 'vehicles',
                can_create: 0,
                can_read: 1,
                can_update: 0,
                can_delete: 0
            }
        ]
    };

    localStorage.setItem('data', JSON.stringify(viewerData));
    return viewerData;
}

/**
 * Set No Access (all permissions denied)
 */
function setNoAccess() {
    const noAccessData = {
        role: 'Guest',
        name: 'Test Guest',
        email: 'guest@test.com',
        module_permissions: []
    };

    localStorage.setItem('data', JSON.stringify(noAccessData));
    return noAccessData;
}

/**
 * View current permissions from localStorage
 */
function viewCurrentPermissions() {
    try {
        const data = localStorage.getItem('data') || localStorage.getItem('user');
        if (!data) {
            console.warn('⚠️ No user data found in localStorage');
            return null;
        }

        const parsed = JSON.parse(data);

        if (!parsed.module_permissions || parsed.module_permissions.length === 0) {
            if (parsed.role?.toLowerCase().includes('super admin')) {
                
            } else {
            
            }
        } else {
            parsed.module_permissions.forEach(perm => {
            
            });
        }

        return parsed;
    } catch (e) {
        console.error('❌ Error reading permissions:', e);
        return null;
    }
}

/**
 * Create custom permissions for testing
 */
function setCustomPermissions(moduleName, permissions = {}) {
    const {
        canCreate = 0,
        canRead = 1,
        canUpdate = 0,
        canDelete = 0
    } = permissions;

    const customData = {
        role: 'Custom User',
        name: 'Test Custom User',
        email: 'custom@test.com',
        module_permissions: [
            {
                module: moduleName,
                can_create: canCreate ? 1 : 0,
                can_read: canRead ? 1 : 0,
                can_update: canUpdate ? 1 : 0,
                can_delete: canDelete ? 1 : 0
            }
        ]
    };

    localStorage.setItem('data', JSON.stringify(customData));
    return customData;
}


function clearUserData() {
    localStorage.removeItem('data');
    localStorage.removeItem('user');
}


function testModulePermissions(moduleName) {

    const data = viewCurrentPermissions();
    if (!data) return;

    const isSuperAdmin = data.role?.toLowerCase().includes('super admin');

    if (isSuperAdmin) {
       
        return {
            canCreate: true,
            canRead: true,
            canUpdate: true,
            canDelete: true
        };
    }

    const perm = data.module_permissions?.find(
        p => p.module?.toLowerCase() === moduleName.toLowerCase()
    );

    if (!perm) {
    
        return {
            canCreate: false,
            canRead: false,
            canUpdate: false,
            canDelete: false
        };
    }

    const result = {
        canCreate: perm.can_create === 1,
        canRead: perm.can_read === 1,
        canUpdate: perm.can_update === 1,
        canDelete: perm.can_delete === 1
    };

    return result;
}

// Export for use in window (browser console)
if (typeof window !== 'undefined') {
    window.permissionDebugger = {
        setSuperAdmin,
        setManagerPermissions,
        setViewerPermissions,
        setNoAccess,
        setCustomPermissions,
        viewCurrentPermissions,
        clearUserData,
        testModulePermissions
    };
}



export default {
    setSuperAdmin,
    setManagerPermissions,
    setViewerPermissions,
    setNoAccess,
    setCustomPermissions,
    viewCurrentPermissions,
    clearUserData,
    testModulePermissions
};
