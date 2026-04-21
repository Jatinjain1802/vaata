/**
 * ⚡ QUICK START GUIDE - Module Permission Control
 *
 * This is a 2-minute guide to add permission control to your component.
 *
 * USAGE: Copy the code examples below into your components
 */

/* ============================================================================
   STEP 1: Import the hook
   ============================================================================ */

// import usePermission from '../../hooks/usePermission';

/* ============================================================================
   STEP 2: Use it in your component (at the top, after state declarations)
   ============================================================================ */

/*
const YourComponent = () => {
    // ... your state declarations ...

    // Add this line (replace 'your_module' with actual module name)
    const { canCreate, canRead, canUpdate, canDelete } = usePermission('your_module');

    // ... rest of your component ...
};
*/

/* ============================================================================
   STEP 3: Apply to your buttons using the 'disabled' prop
   ============================================================================ */

/*
// ✅ Add/Create Button:
<button
  onClick={handleAdd}
  disabled={!canCreate}  // 👈 Add this
>
  Add New
</button>

// ✅ Edit/Update Button:
<button
  onClick={() => handleEdit(id)}
  disabled={!canUpdate}  // 👈 Add this
>
  Edit
</button>

// ✅ Delete Button:
<button
  onClick={() => handleDelete(id)}
  disabled={!canDelete}  // 👈 Add this
>
  Delete
</button>
*/

/* ============================================================================
   STEP 4 (Optional): Add permission checks in your handlers
   ============================================================================ */

/*
const handleEdit = (id) => {
    if (!canUpdate) {
        showErrorToast('You do not have permission to edit');
        return;
    }
    // ... your edit logic ...
};

const handleDelete = (id) => {
    if (!canDelete) {
        showErrorToast('You do not have permission to delete');
        return;
    }
    // ... your delete logic ...
};
*/

/* ============================================================================
   STEP 5 (Optional): Apply to Bootstrap modals
   ============================================================================ */

/*
<button
    data-bs-toggle={canCreate ? "modal" : undefined}     // 👈 Conditionally enable modal
    data-bs-target={canCreate ? "#add_modal" : undefined}
    disabled={!canCreate}
>
    Add New
</button>
*/

// ============================================================================
// MODULE NAMES (use these exact names or check with backend team)
// ============================================================================
/*
Common module names:
  - 'employees' or 'users'
  - 'vehicles'
  - 'customers'
  - 'products'
  - 'orders'
  - 'inventory'
  - 'reports'
  - 'roles'
  - 'settings'

The module name MUST match what's in localStorage:
{
  "module_permissions": [
    { "module": "employees", "can_create": 1, ... }
              ^^^^^^^^^^^
              This name must match your hook parameter
  ]
}
*/


/* ============================================================================
   COMPLETE EXAMPLE (Copy this into a .jsx file to use)
   ============================================================================

import React, { useState } from 'react';
import usePermission from '../../hooks/usePermission';
import { showSuccessToast, showErrorToast } from '../../utils/customToast';

const ProductList = () => {
  const [products, setProducts] = useState([]);

  // Get permissions
  const { canCreate, canUpdate, canDelete } = usePermission('products');

  const handleAdd = () => {
    if (!canCreate) {
      showErrorToast('No permission to create');
      return;
    }
    // add logic
  };

  const handleEdit = (id) => {
    if (!canUpdate) {
      showErrorToast('No permission to edit');
      return;
    }
    // edit logic
  };

  const handleDelete = (id) => {
    if (!canDelete) {
      showErrorToast('No permission to delete');
      return;
    }
    // delete logic
  };

  return (
    <div>
      <button onClick={handleAdd} disabled={!canCreate}>
        Add Product
      </button>

      {products.map(product => (
        <div key={product.id}>
          <span>{product.name}</span>
          <button onClick={() => handleEdit(product.id)} disabled={!canUpdate}>
            Edit
          </button>
          <button onClick={() => handleDelete(product.id)} disabled={!canDelete}>
            Delete
          </button>
        </div>
      ))}
    </div>
  );
};

export default ProductList;
   ============================================================================ */


// ============================================================================
// TESTING
// ============================================================================
/*
To test different permission scenarios, modify localStorage in browser console:

// Test 1: Super Admin (all permissions)
localStorage.setItem('data', JSON.stringify({
  role: 'Super Admin',
  module_permissions: []
}));
location.reload();

// Test 2: User with specific permissions
localStorage.setItem('data', JSON.stringify({
  role: 'Manager',
  module_permissions: [{
    module: 'products',
    can_create: 1,
    can_read: 1,
    can_update: 1,
    can_delete: 0  // Delete button will be disabled
  }]
}));
location.reload();

// Test 3: User with no permissions
localStorage.setItem('data', JSON.stringify({
  role: 'Viewer',
  module_permissions: []
}));
location.reload();
*/

// ============================================================================
// TROUBLESHOOTING
// ============================================================================
/*
Problem: All buttons are disabled even for Super Admin
Solution:
  1. Check browser console for warnings from usePermission
  2. Verify localStorage has 'data' or 'user' key
  3. Check that role is 'Super Admin', 'SuperAdmin', or 'SA'

Problem: Permissions not updating after login
Solution:
  1. Ensure login sets localStorage correctly
  2. Reload page or navigate to refresh component
  3. Check that module_permissions array exists in user data

Problem: Wrong permissions showing
Solution:
  1. Verify module name matches exactly (case-insensitive)
  2. Check localStorage structure in browser DevTools
  3. Ensure can_create/can_read/can_update/can_delete are 0 or 1

For more help, check EXAMPLE_ProductManagement.jsx for a working example.
*/

// ============================================================================
// NOTE: This is a documentation/guide file.
// Copy the code snippets above into your actual component files (.jsx)
// ============================================================================

