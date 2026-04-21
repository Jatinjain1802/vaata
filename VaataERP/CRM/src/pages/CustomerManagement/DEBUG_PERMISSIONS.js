/**
 * Customer Management Permissions - Debug & Fix Script
 * 
 * Run this in Browser Console (F12) to check and fix permissions
 */

// ============================================
// STEP 1: CHECK CURRENT PERMISSIONS
// ============================================

console.log('=== CHECKING CURRENT PERMISSIONS ===');

// Get user data
const userData = JSON.parse(localStorage.getItem('data') || localStorage.getItem('user') || '{}');
console.log('User Data:', userData);
console.log('Role:', userData?.role);
console.log('Module Permissions:', userData?.module_permissions);

// Check if customer module exists
const customerModule = userData?.module_permissions?.find(p => p.module?.toLowerCase() === 'customer');
console.log('Customer Module Found:', customerModule);

if (customerModule) {
    console.log('Customer Permissions:', {
        can_create: customerModule.can_create,
        can_read: customerModule.can_read,
        can_update: customerModule.can_update,
        can_delete: customerModule.can_delete
    });
}

// ============================================
// STEP 2: COMMON ISSUES
// ============================================

console.log('\n=== CHECKING FOR COMMON ISSUES ===');

// Issue 1: Module name mismatch
const moduleNames = userData?.module_permissions?.map(p => p.module) || [];
console.log('All Module Names:', moduleNames);
console.log('Has "customer"?', moduleNames.includes('customer'));
console.log('Has "customers"?', moduleNames.includes('customers'));
console.log('Has "Customer"?', moduleNames.includes('Customer'));

// Issue 2: Permission values not 0 or 1
if (customerModule) {
    console.log('Permission Types:', {
        can_create: typeof customerModule.can_create,
        can_update: typeof customerModule.can_update,
        can_delete: typeof customerModule.can_delete
    });

    console.log('Permission Values (should be 0 or 1):', {
        can_create: customerModule.can_create,
        can_update: customerModule.can_update,
        can_delete: customerModule.can_delete
    });
}

// Issue 3: Check customer_details module
const customerDetailsModule = userData?.module_permissions?.find(p => p.module?.toLowerCase() === 'customer_details');
console.log('Customer Details Module Found:', customerDetailsModule);

// ============================================
// STEP 3: QUICK FIXES
// ============================================

console.log('\n=== QUICK FIXES ===');

// FIX 1: Set Full Permissions for Testing
window.setFullPermissions = function () {
    const newData = {
        role: 'Super Admin',
        module_permissions: []
    };
    localStorage.setItem('data', JSON.stringify(newData));
    console.log('✅ Full permissions set! Reload page now.');
    console.log('Run: location.reload()');
};

// FIX 2: Set Manager Permissions (No Delete)
window.setManagerPermissions = function () {
    const newData = {
        role: 'Manager',
        module_permissions: [
            {
                module: 'customer',
                can_create: 1,
                can_read: 1,
                can_update: 1,
                can_delete: 0
            },
            {
                module: 'customer_details',
                can_create: 0,
                can_read: 1,
                can_update: 1,
                can_delete: 0
            }
        ]
    };
    localStorage.setItem('data', JSON.stringify(newData));
    console.log('✅ Manager permissions set! Reload page now.');
    console.log('Run: location.reload()');
};

// FIX 3: Set Viewer Permissions (Read Only)
window.setViewerPermissions = function () {
    const newData = {
        role: 'Viewer',
        module_permissions: [
            {
                module: 'customer',
                can_create: 0,
                can_read: 1,
                can_update: 0,
                can_delete: 0
            },
            {
                module: 'customer_details',
                can_create: 0,
                can_read: 1,
                can_update: 0,
                can_delete: 0
            }
        ]
    };
    localStorage.setItem('data', JSON.stringify(newData));
    console.log('✅ Viewer permissions set! Reload page now.');
    console.log('Run: location.reload()');
};

// FIX 4: Add customer module if missing
window.addCustomerModule = function () {
    const data = JSON.parse(localStorage.getItem('data') || '{}');

    if (!data.module_permissions) {
        data.module_permissions = [];
    }

    // Remove old customer module if exists
    data.module_permissions = data.module_permissions.filter(
        p => p.module?.toLowerCase() !== 'customer'
    );

    // Add new customer module
    data.module_permissions.push({
        module: 'customer',
        can_create: 1,
        can_read: 1,
        can_update: 1,
        can_delete: 1
    });

    localStorage.setItem('data', JSON.stringify(data));
    console.log('✅ Customer module added with full permissions!');
    console.log('Run: location.reload()');
};

// FIX 5: Fix module name if it's "customers" (plural)
window.fixModuleName = function () {
    const data = JSON.parse(localStorage.getItem('data') || '{}');

    if (!data.module_permissions) {
        console.log('❌ No module_permissions found');
        return;
    }

    // Find and fix "customers" to "customer"
    let fixed = false;
    data.module_permissions.forEach(p => {
        if (p.module === 'customers') {
            p.module = 'customer';
            fixed = true;
        }
    });

    if (fixed) {
        localStorage.setItem('data', JSON.stringify(data));
        console.log('✅ Fixed: "customers" → "customer"');
        console.log('Run: location.reload()');
    } else {
        console.log('ℹ️ No fix needed. Module name is correct.');
    }
};

// ============================================
// STEP 4: USAGE INSTRUCTIONS
// ============================================

console.log('\n=== HOW TO USE ===');
console.log('Run these functions in console:');
console.log('');
console.log('1. setFullPermissions()      - Super Admin (all access)');
console.log('2. setManagerPermissions()   - Manager (no delete)');
console.log('3. setViewerPermissions()    - Viewer (read only)');
console.log('4. addCustomerModule()       - Add customer module');
console.log('5. fixModuleName()           - Fix "customers" to "customer"');
console.log('');
console.log('After running any fix, reload page:');
console.log('location.reload()');

// ============================================
// STEP 5: TEST PERMISSION HOOK
// ============================================

console.log('\n=== TEST PERMISSION VALUES ===');

// Simulate hook logic
function testPermission(moduleName) {
    const data = JSON.parse(localStorage.getItem('data') || '{}');

    // Check Super Admin
    const role = (data?.role || '').toLowerCase().trim();
    if (role === 'super admin' || role === 'superadmin') {
        return {
            canCreate: true,
            canRead: true,
            canUpdate: true,
            canDelete: true
        };
    }

    // Find module
    const permission = data?.module_permissions?.find(
        p => p?.module?.toLowerCase().trim() === moduleName.toLowerCase().trim()
    );

    if (!permission) {
        return {
            canCreate: false,
            canRead: false,
            canUpdate: false,
            canDelete: false
        };
    }

    return {
        canCreate: Number(permission.can_create) === 1,
        canRead: Number(permission.can_read) === 1,
        canUpdate: Number(permission.can_update) === 1,
        canDelete: Number(permission.can_delete) === 1
    };
}

console.log('Testing "customer" module:');
const customerPerms = testPermission('customer');
console.log('Results:', customerPerms);

console.log('\nTesting "customer_details" module:');
const detailsPerms = testPermission('customer_details');
console.log('Results:', detailsPerms);

// ============================================
// FINAL RECOMMENDATIONS
// ============================================

console.log('\n=== RECOMMENDATIONS ===');

if (!userData.module_permissions) {
    console.log('❌ ISSUE: No module_permissions array found');
    console.log('   FIX: Run setManagerPermissions() or addCustomerModule()');
} else if (!customerModule) {
    console.log('❌ ISSUE: "customer" module not found in permissions');
    console.log('   Available modules:', moduleNames);
    console.log('   FIX: Run addCustomerModule() or fixModuleName()');
} else if (
    typeof customerModule.can_create !== 'number' ||
    typeof customerModule.can_update !== 'number' ||
    typeof customerModule.can_delete !== 'number'
) {
    console.log('⚠️  WARNING: Permission values are not numbers');
    console.log('   FIX: Run setManagerPermissions() to reset');
} else {
    console.log('✅ Permissions look correct!');
    console.log('   If buttons still not working, check browser console for errors');
}

console.log('\n=== DEBUG COMPLETE ===');
