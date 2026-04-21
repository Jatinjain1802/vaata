
const data = localStorage.getItem('data');
if (!data) {
    console.error(' ISSUE: No data in localStorage');
} else {
    console.log('✅ localStorage data found');
    const userData = JSON.parse(data);
}

if (userData?.module_permissions) {
    const moduleNames = userData.module_permissions.map(m => m.module);

    console.log('\n=== MODULE NAME CHECK ===');

    // Customer module
    if (moduleNames.includes('customer')) {
        console.log('"customer" module found (correct for Customer Management)');
    } else if (moduleNames.includes('customers')) {
        console.error('❌ ISSUE: Found "customers" (plural) - should be "customer" (singular)');
        console.log('   FIX: Run fixModuleName() in console');
    } else {
        console.warn('⚠️  "customer" module not found in permissions');
    }

    // Product module
    if (moduleNames.includes('product')) {
        console.log('✅ "product" module found (correct for Product Management)');
    } else if (moduleNames.includes('products')) {
        console.error('❌ ISSUE: Found "products" (plural) - should be "product" (singular)');
    } else {
        console.warn('⚠️  "product" module not found in permissions');
    }

    // Customer details module
    if (moduleNames.includes('customer_details')) {
        console.log('✅ "customer_details" module found (for customer detail pages)');
    }
}

// Check 3: Permission values
console.log('\n=== PERMISSION VALUES CHECK ===');
if (userData?.module_permissions) {
    userData.module_permissions.forEach(module => {
        console.log(`\nModule: ${module.module}`);

        const issues = [];

        // Check data types
        if (typeof module.can_create !== 'number') {
            issues.push(`can_create is ${typeof module.can_create}, should be number`);
        }
        if (typeof module.can_update !== 'number') {
            issues.push(`can_update is ${typeof module.can_update}, should be number`);
        }
        if (typeof module.can_delete !== 'number') {
            issues.push(`can_delete is ${typeof module.can_delete}, should be number`);
        }

        // Check values are 0 or 1
        if (![0, 1].includes(module.can_create)) {
            issues.push(`can_create value is ${module.can_create}, should be 0 or 1`);
        }
        if (![0, 1].includes(module.can_update)) {
            issues.push(`can_update value is ${module.can_update}, should be 0 or 1`);
        }
        if (![0, 1].includes(module.can_delete)) {
            issues.push(`can_delete value is ${module.can_delete}, should be 0 or 1`);
        }

        if (issues.length > 0) {
            console.error('❌ ISSUES:');
            issues.forEach(issue => console.error('   - ' + issue));
        } else {
            console.log('✅ All permission values are correct (0 or 1)');
            console.log(`   create: ${module.can_create}, update: ${module.can_update}, delete: ${module.can_delete}`);
        }
    });
}




// Quick fix function
window.setTestPermissions = function () {
    localStorage.setItem('data', JSON.stringify({
        role: 'Manager',
        module_permissions: [
            { module: 'customer', can_create: 1, can_read: 1, can_update: 1, can_delete: 0 },
            { module: 'customer_details', can_create: 0, can_read: 1, can_update: 1, can_delete: 0 },
            { module: 'product', can_create: 1, can_read: 1, can_update: 1, can_delete: 0 }
        ]
    }));
};
