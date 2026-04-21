import React, { useState, useEffect } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import usePermission from "../../hooks/usePermission";

const RolePermissions = () => {
    const { roleId } = useParams();
    const navigate = useNavigate();
    const { canUpdate } = usePermission('roles');
    const [roleName, setRoleName] = useState("");
    const [modules, setModules] = useState([]);
    const [permissions, setPermissions] = useState([]);
    const [assignedPermissions, setAssignedPermissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedModule, setExpandedModule] = useState(null);

    const toggleModule = (moduleName) => {
        setExpandedModule((prev) => (prev === moduleName ? null : moduleName));
    };

    useEffect(() => {
        if (roleId) {
            fetchData();
        }
    }, [roleId]);

    const fetchData = async () => {
        try {
            setLoading(true);
            // 1. Get Role Details (for name)
            const roleRes = await axios.get(`http://localhost:7000/api/roles/${roleId}`, { withCredentials: true });
            if (roleRes.data && roleRes.data.length > 0) {
                setRoleName(roleRes.data[0].name);
            }

            // 2. Get all distinct modules
            const modulesRes = await axios.get("http://localhost:7000/api/permissions/get/modules/list", { withCredentials: true });


            // 3. Get all permissions
            const permissionsRes = await axios.get("http://localhost:7000/api/permissions/get", { withCredentials: true });

            let combinedPermissions = [...permissionsRes.data];

            // Map new modules (modals) to existing permission keys to ensure they are dynamic and controlled by the system
            const moduleAliases = {
                "brand_new_customer": "customer",
                "refusal_and_issue": "orders",
                "payment_collection": "orders",
                "payment_requests": "orders",
                "live_tracking_and_amendments": "shop_visits",
                "auto_invoice": "verifyProof",
                "employee_alerts": "employees",
                "order_delivery_alerts": "orders",
                "employee_reports": "employees",
                "delivery_report": "deliveryplans",
                "expense_report": "expense",
                "custom_report": "customreports",
                "collateral_report": "collateralreports",
                "product_reports": "product"
            };

            // Dynamically add alias permissions based on existing source modules
            const idMap = {}; // Map real IDs to virtual IDs

            Object.entries(moduleAliases).forEach(([alias, sourceModule]) => {
                // Find permissions for the source module
                const sourcePerms = combinedPermissions.filter(p => p.module === sourceModule);

                if (sourcePerms.length > 0) {
                    sourcePerms.forEach(perm => {
                        // Create a virtual permission entry with a UNIQUE ID
                        // This allows independent UI control
                        const virtualId = `virtual-${alias}-${perm.id}`;
                        combinedPermissions.push({
                            ...perm,
                            id: virtualId,
                            originalId: perm.id,
                            module: alias,
                            isVirtual: true
                        });

                        if (!idMap[perm.id]) idMap[perm.id] = [];
                        idMap[perm.id].push(virtualId);
                    });
                }
            });

            setPermissions(combinedPermissions);

            // Update modules list to include aliases that were successfully mapped (and thus exist in the system)
            const availableAliases = Object.keys(moduleAliases).filter(alias =>
                combinedPermissions.some(p => p.module === alias)
            );

            const allModules = Array.from(new Set([...modulesRes.data, ...availableAliases]));
            setModules(allModules.sort());

            // 4. Get role-specific permissions
            const rolePermissionsRes = await axios.get(`http://localhost:7000/api/role/permissions/role/${roleId}`, { withCredentials: true });
            const serverIds = rolePermissionsRes.data.map((p) => p.id);

            // Merge server IDs with their corresponding virtual IDs for initial UI state
            let initialAssignedIds = [...serverIds];
            serverIds.forEach(realId => {
                if (idMap[realId]) {
                    initialAssignedIds.push(...idMap[realId]);
                }
            });

            setAssignedPermissions(initialAssignedIds);

            setLoading(false);
        } catch (err) {
            console.error("Error fetching data:", err);
            showErrorToast("Failed to load data");
            setLoading(false);
        }
    };


    // Helper to sync Virtual and Real permissions
    const getSyncedIds = (idsToToggle) => {
        const allIds = new Set(idsToToggle);
        idsToToggle.forEach(id => {
            const perm = permissions.find(p => p.id === id);
            if (perm) {
                if (perm.isVirtual && perm.originalId) {
                    // If it's virtual, toggle the original too
                    allIds.add(perm.originalId);
                } else if (!perm.isVirtual) {
                    // If it's real, toggle any virtuals that map to it
                    permissions.filter(p => p.isVirtual && p.originalId === id).forEach(p => allIds.add(p.id));
                }
            }
        });
        return Array.from(allIds);
    };

    const handlePermissionToggle = (permissionId) => {
        const idsToToggle = getSyncedIds([permissionId]);

        setAssignedPermissions((prev) => {
            const isSelected = prev.includes(permissionId);
            if (isSelected) {
                return prev.filter((id) => !idsToToggle.includes(id));
            } else {
                return [...prev, ...idsToToggle.filter(id => !prev.includes(id))];
            }
        });
    };

    const handleSelectAllModule = (moduleName, isChecked) => {
        const modulePermissionIds = permissions
            .filter((p) => p.module === moduleName)
            .map((p) => p.id);

        const syncedModuleIds = getSyncedIds(modulePermissionIds);

        setAssignedPermissions((prev) => {
            if (isChecked) {
                const newIds = syncedModuleIds.filter((id) => !prev.includes(id));
                return [...prev, ...newIds];
            } else {
                return prev.filter((id) => !syncedModuleIds.includes(id));
            }
        });
    };

    const handleSelectAllGlobal = (isChecked) => {
        if (isChecked) {
            const allPermissionIds = permissions.map((p) => p.id);
            setAssignedPermissions(allPermissionIds);
        } else {
            setAssignedPermissions([]);
        }
    };

    const groupPermissions = (perms) => {
        const groups = {};
        perms.forEach(p => {
            let name = p.action.replace(/^can_/, '');
            let type = 'view';

            if (name.includes('create') || name.includes('add')) {
                type = 'create';
                name = name.replace(/_?create_?|_?add_?/, '');
            } else if (name.includes('edit') || name.includes('update')) {
                type = 'edit';
                name = name.replace(/_?edit_?|_?update_?/, '');
            } else if (name.includes('delete') || name.includes('remove') || name.includes('destroy')) {
                type = 'delete';
                name = name.replace(/_?delete_?|_?remove_?|_?destroy_?/, '');
            } else if (name.includes('view') || name.includes('read') || name.includes('show')) {
                type = 'view';
                name = name.replace(/_?view_?|_?read_?|_?show_?/, '');
            }

            // Cleanup underscores and trim
            name = name.replace(/_/g, ' ').trim();
            if (!name) name = "General";

            if (!groups[name]) {
                groups[name] = { name, create: null, edit: null, delete: null, view: null, all: [] };
            }
            groups[name][type] = p;
            groups[name].all.push(p);
        });
        return Object.values(groups);
    };

    const handleSelectAllRow = (rowPerms, isChecked) => {
        let rowIds = [];
        if (Array.isArray(rowPerms)) {
            rowIds = rowPerms.map(p => p.id);
        } else if (typeof rowPerms === 'string') {
            rowIds = permissions.filter(p => p.module === rowPerms).map(p => p.id);
        }

        const syncedRowIds = getSyncedIds(rowIds);

        setAssignedPermissions(prev => {
            if (isChecked) {
                const newIds = syncedRowIds.filter(id => !prev.includes(id));
                return [...prev, ...newIds];
            } else {
                return prev.filter(id => !syncedRowIds.includes(id));
            }
        });
    };

    const handleSelectAllCategory = (categoryName, isChecked) => {
        const category = categories.find(c => c.name === categoryName);
        if (!category) return;

        const categoryPermissionIds = permissions
            .filter(p => category.modules.includes(p.module))
            .map(p => p.id);

        const syncedCategoryIds = getSyncedIds(categoryPermissionIds);

        setAssignedPermissions(prev => {
            if (isChecked) {
                const newIds = syncedCategoryIds.filter(id => !prev.includes(id));
                return [...prev, ...newIds];
            } else {
                return prev.filter(id => !syncedCategoryIds.includes(id));
            }
        });
    };

    // Helper to categorize items
    const getCategory = (moduleName) => {
        const lowerMod = moduleName.toLowerCase();

        // Order matters for priority matching (e.g. 'collateral' vs 'inventory')
        const categoryKeywords = [
            { name: "Support Issues", keywords: ["support", "issue", "report issue", "report_issue"] },
            { name: "Reports Module", keywords: ["report"] },
            { name: "Marketing Collaterals", keywords: ["collateral", "marketing"] },
            { name: "Employees", keywords: ["employee", "role", "permission", "vehicle"] },
            { name: "Attendances", keywords: ["attendance", "leave", "expense", "holiday", "shop visit", "shop_visit"] },
            { name: "Customer", keywords: ["customer", "lead", "shop", "brand new customer", "brand_new_customer"] },
            { name: "Products", keywords: ["product", "stock", "inventory", "category", "coupon", "offer"] },
            { name: "Targets Setting", keywords: ["target"] },
            { name: "Day Planning", keywords: ["day plan", "day_plan"] },
            { name: "Delivery Plan", keywords: ["delivery plan", "delivery_plan"] },
            { name: "Delivery & Invoicing Control", keywords: ["verify proof", "verify_proof", "delivery invoice", "delivery_invoice", "auto invoice", "auto_invoice"] },
            { name: "Order Management", keywords: ["order", "refusal"] },
            { name: "Payments", keywords: ["payment", "collection", "request"] },
            { name: "Live Tracking & Amendments", keywords: ["live tracking", "live_tracking", "amendment", "amandent", "tracking"] },
            { name: "Notifications & Alerts", keywords: ["alert", "notification"] }
        ];

        for (const { name, keywords } of categoryKeywords) {
            if (keywords.some(k => lowerMod.includes(k))) return name;
        }
        return "Delivery Plan & Invoicing";
    };

    // Derived state: Group modules into categories
    const categories = React.useMemo(() => {
        if (!modules.length && !permissions.length) return [];

        const grouped = {};
        const assignedModules = new Set();

        modules.forEach(mod => {
            const cat = getCategory(mod);
            if (!grouped[cat]) grouped[cat] = [];
            if (!grouped[cat].includes(mod)) {
                grouped[cat].push(mod);
                assignedModules.add(mod);
            }
        });

        permissions.forEach(p => {
            if (!assignedModules.has(p.module)) {
                const cat = getCategory(p.module);
                if (!grouped[cat]) grouped[cat] = [];
                if (!grouped[cat].includes(p.module)) {
                    grouped[cat].push(p.module);
                    assignedModules.add(p.module);
                }
            }
        });

        // Exact order requested
        const order = [
            "Employees",
            "Attendances",
            "Customer",
            "Products",
            "Marketing Collaterals",
            "Targets Setting",
            "Day Planning",
            "Delivery Plan",
            "Delivery & Invoicing Control",
            "Order Management",
            "Support Issues",
            "Payments",
            "Live Tracking & Amendments",
            "Notifications & Alerts",
            "Reports Module",
            "Delivery Plan & Invoicing"
        ];

        return Object.keys(grouped)
            .sort((a, b) => {
                const idxA = order.indexOf(a);
                const idxB = order.indexOf(b);
                const valA = idxA === -1 ? 999 : idxA;
                const valB = idxB === -1 ? 999 : idxB;
                return valA - valB;
            })
            .map(cat => ({
                name: cat,
                modules: grouped[cat].sort()
            }));
    }, [modules, permissions]);

    const getPermissionByType = (modulePerms, type) => {
        return modulePerms.find(p => {
            const action = p.action.toLowerCase();
            if (type === 'create') return action.includes('create') || action.includes('add');
            if (type === 'edit') return action.includes('edit') || action.includes('update');
            if (type === 'delete') return action.includes('delete') || action.includes('remove') || action.includes('destroy');
            if (type === 'view') return action.includes('view') || action.includes('read') || action.includes('show') || action.includes('list');
            return false;
        });
    };

    const savePermissions = async () => {
        try {
            // Resolve virtual IDs back to original IDs
            const finalIds = new Set();
            assignedPermissions.forEach(id => {
                const perm = permissions.find(p => p.id === id);
                if (perm) {
                    finalIds.add(perm.isVirtual ? perm.originalId : perm.id);
                } else {
                    // Fallback if not found (shouldn't happen)
                    finalIds.add(id);
                }
            });

            await axios.post(
                "http://localhost:7000/api/role/permissions/bulk-assign",
                {
                    role_id: roleId,
                    permission_ids: Array.from(finalIds),
                },
                { withCredentials: true }
            );

            showSuccessToast("Permissions updated successfully!");
            setTimeout(() => {
                navigate("/roles");
            }, 1500);
        } catch (err) {
            console.error("Error saving permissions:", err);
            showErrorToast("Failed to save permissions");
        }
    };

    if (loading) {
        return (
            <div className="page-wrapper">
                <div className="content">
                    <div className="text-center py-5">
                        <div className="spinner-border text-primary" role="status">
                            <span className="visually-hidden">Loading...</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="page-wrapper">
            <div className="content">
                <div className="card">
                    <div className="card-header d-flex justify-content-between align-items-center">
                        <h4 className="card-title mb-0">
                            Manage Permissions for <span className="text-primary">{roleName}</span>
                        </h4>
                        <div className="d-flex align-items-center gap-3">
                            <div className="form-check m-0">
                                <input
                                    type="checkbox"
                                    className="form-check-input"
                                    id="select-all-global"
                                    checked={permissions.length > 0 && assignedPermissions.length === permissions.length}
                                    onChange={(e) => handleSelectAllGlobal(e.target.checked)}
                                    style={{ cursor: 'pointer' }}
                                    disabled={!canUpdate}
                                />
                                <label className="form-check-label fw-bold" htmlFor="select-all-global" style={{ cursor: canUpdate ? 'pointer' : 'not-allowed' }}>
                                    Select All Permissions
                                </label>
                            </div>
                            <button className="btn btn-outline-secondary" onClick={() => navigate("/roles")}>
                                <i className="isax isax-arrow-left-2 me-1"></i> Back to Roles
                            </button>
                        </div>
                    </div>
                    <div className="card-body">
                        <style>{`
                            .accordion-grid-wrapper {
                                display: grid;
                                grid-template-rows: 0fr;
                                transition: grid-template-rows 0.35s ease-out;
                            }
                            .accordion-grid-wrapper.open {
                                grid-template-rows: 1fr;
                            }
                            .accordion-inner {
                                overflow: hidden;
                            }
                            .accordion-button::after {
                                display: none !important;
                            }
                            .accordion-button .isax {
                                transition: transform 0.3s ease;
                            }
                            .accordion-button:not(.collapsed) .isax {
                                transform: rotate(-180deg);
                            }
                        `}</style>
                        <div className="row">
                            {[0, 1].map((colIndex) => (
                                <div key={colIndex} className="col-md-6">
                                    <div className="accordion" id={`accordion-${colIndex}`}>
                                        {categories
                                            .filter((_, index) => index % 2 === colIndex)
                                            .map((category) => {
                                                const isExpanded = expandedModule === category.name;
                                                const categoryPerms = permissions.filter(p => category.modules.includes(p.module));
                                                const categoryPermIds = categoryPerms.map(p => p.id);
                                                const isCategoryChecked = categoryPermIds.length > 0 && categoryPermIds.every(id => assignedPermissions.includes(id));

                                                return (
                                                    <div key={category.name} className="accordion-item mb-3 shadow-sm border-0">
                                                        <h2 className="accordion-header" id={`heading-${category.name.replace(/\s+/g, '')}`}>
                                                            <button
                                                                className={`accordion-button ${isExpanded ? '' : 'collapsed'} text-dark ${isExpanded ? '' : 'bg-light'}`}
                                                                type="button"
                                                                onClick={() => toggleModule(category.name)}
                                                                aria-expanded={isExpanded}
                                                            >
                                                                <input
                                                                    className="form-check-input me-3"
                                                                    type="checkbox"
                                                                    checked={isCategoryChecked}
                                                                    onChange={(e) => handleSelectAllCategory(category.name, e.target.checked)}
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    style={{ cursor: 'pointer', width: '1.2em', height: '1.2em', borderColor: '#051321' }}
                                                                    disabled={!canUpdate}
                                                                />
                                                                <span className="fs-18 fw-bold text-capitalize">{category.name}</span>
                                                                <i className="isax isax-arrow-down-1 ms-auto fs-15 text-dark"></i>
                                                            </button>
                                                        </h2>
                                                        <div className={`accordion-grid-wrapper ${isExpanded ? 'open' : ''}`}>
                                                            <div className="accordion-inner">
                                                                <div className="accordion-body p-0">
                                                                    <div className="table-responsive table-nowrap">
                                                                        <table className="table border mb-0">
                                                                            <thead className="table-light">
                                                                                <tr>
                                                                                    <th className="w-50 ps-4 fw-semibold text-black">Module</th>
                                                                                    <th className="text-center fw-semibold text-black">Create</th>
                                                                                    <th className="text-center fw-semibold text-black">Edit</th>
                                                                                    <th className="text-center fw-semibold text-black">Delete</th>
                                                                                    <th className="text-center fw-semibold text-black">View</th>
                                                                                    <th className="text-center fw-semibold text-black">Allow All</th>
                                                                                </tr>
                                                                            </thead>
                                                                            <tbody>
                                                                                {category.modules.map((modName) => {
                                                                                    const modPerms = permissions.filter(p => p.module === modName);
                                                                                    const rowIds = modPerms.map(p => p.id);
                                                                                    const isRowFullChecked = rowIds.length > 0 && rowIds.every(id => assignedPermissions.includes(id));

                                                                                    return (
                                                                                        <tr key={modName}>
                                                                                            <td className="ps-4 text-capitalize fw-medium">
                                                                                                {modName.replace(/_/g, ' ')}
                                                                                            </td>
                                                                                            {['create', 'edit', 'delete', 'view'].map(type => {
                                                                                                const perm = getPermissionByType(modPerms, type);
                                                                                                return (
                                                                                                    <td key={type} className="text-center">
                                                                                                        {perm ? (
                                                                                                            <div className="form-check d-flex justify-content-center">
                                                                                                                <input
                                                                                                                    className="form-check-input"
                                                                                                                    type="checkbox"
                                                                                                                    checked={assignedPermissions.includes(perm.id)}
                                                                                                                    onChange={() => handlePermissionToggle(perm.id)}
                                                                                                                    style={{ cursor: 'pointer', width: '1.2em', height: '1.2em', borderColor: 'black' }} disabled={!canUpdate}
                                                                                                                />
                                                                                                            </div>
                                                                                                        ) : (
                                                                                                            <span className="text-muted opacity-25">-</span>
                                                                                                        )}
                                                                                                    </td>
                                                                                                );
                                                                                            })}
                                                                                            <td className="text-center">
                                                                                                {rowIds.length > 0 && (
                                                                                                    <div className="form-check d-flex justify-content-center">
                                                                                                        <input
                                                                                                            className="form-check-input"
                                                                                                            type="checkbox"
                                                                                                            checked={isRowFullChecked}
                                                                                                            onChange={(e) => handleSelectAllRow(modName, e.target.checked)}
                                                                                                            style={{ cursor: 'pointer', width: '1.2em', height: '1.2em', borderColor: 'black' }} disabled={!canUpdate}
                                                                                                        />
                                                                                                    </div>
                                                                                                )}
                                                                                            </td>
                                                                                        </tr>
                                                                                    );
                                                                                })}
                                                                            </tbody>
                                                                        </table>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="card-footer text-end">
                        <button className="btn btn-outline-secondary me-2" onClick={() => navigate("/roles")}>
                            Cancel
                        </button>
                        <button className="btn btn-primary" onClick={savePermissions} disabled={!canUpdate}>
                            <i className="isax isax-save-2 me-1"></i> Save Changes
                        </button>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default RolePermissions;
