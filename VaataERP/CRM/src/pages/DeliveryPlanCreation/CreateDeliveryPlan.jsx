import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import Select from "react-select";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import DataTable from "react-data-table-component";
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const SortableItem = ({ id, index, order, onRemove }) => {
    const stringId = String(id);
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id: stringId });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        backgroundColor: isDragging ? '#fdfdfe' : '#fff',
        border: isDragging ? '1.5px solid #3b82f6' : '1px solid #f1f5f9',
        borderRadius: '12px',
        marginBottom: '10px',
        display: 'flex',
        alignItems: 'center',
        padding: '12px',
        boxShadow: isDragging ? '0 12px 24px -10px rgba(59, 130, 246, 0.3)' : '0 2px 4px rgba(0,0,0,0.02)',
        width: '100%',
        zIndex: isDragging ? 100 : 1,
        position: 'relative',
        opacity: isDragging ? 0.9 : 1,
        cursor: 'grab'
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            {/* Step Indicator Zone */}
            <div className="d-flex align-items-center gap-2 border-end pe-3 me-3" style={{ minWidth: '75px' }}>
                <i className="isax isax-more-2 fs-5 opacity-25"></i>
                <div className="d-flex flex-column align-items-center">
                    <span className="text-uppercase text-muted fw-bold" style={{ fontSize: '7px', letterSpacing: '0.8px', lineHeight: '1' }}>SHOP</span>
                    <span className="h5 mb-0 fw-bold text-primary" style={{ lineHeight: '1.2' }}>{String(index + 1).padStart(2, '0')}</span>
                </div>
            </div>

            {/* Core Info: Flexible & Responsive */}
            <div className="flex-grow-1 min-width-0 pe-2">
                <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                    <span className="fw-bold text-dark font-xs opacity-75">#{order.order_uid || order.id}</span>
                    <span className={`badge mini-chip badge-soft-${order.plan_context === 'RE-DELIVERY' ? 'danger' : order.plan_context === 'RE-ATTEMPT' ? 'warning' : 'success'}`}>
                        {order.plan_context || 'NEW'}
                    </span>
                </div>

                <h6 className="fw-bold text-dark mb-1 text-truncate" style={{ fontSize: '14px', letterSpacing: '-0.2px' }}>
                    {order.customer_name}
                </h6>

                <div className="d-flex align-items-center text-muted" style={{ fontSize: '11.5px' }}>
                    <i className="isax isax-location me-1 text-primary opacity-75"></i>
                    <span className="text-truncate">
                        {order.shipping_address || order.area}
                    </span>
                </div>
            </div>

            {/* Remove Action */}
            <div className="ms-auto d-flex align-items-center" onPointerDown={e => e.stopPropagation()}>
                <button
                    className="btn btn-soft-danger rounded-circle border-0 shadow-sm d-flex align-items-center justify-content-center"
                    onClick={(e) => { e.stopPropagation(); onRemove(order.id); }}
                    title="Remove item"
                    style={{ width: '38px', height: '38px', padding: '0' }}
                >
                    <i className="isax isax-trash" style={{ fontSize: '14px' }}></i>
                </button>
            </div>
        </div>
    );
};


const CreateDeliveryPlan = () => {
    const navigate = useNavigate();

    const [availableAreas, setAvailableAreas] = useState([]);
    const [pendingOrders, setPendingOrders] = useState([]);
    const [filteredOrders, setFilteredOrders] = useState([]);
    const [selectedOrders, setSelectedOrders] = useState([]);

    const [agents, setAgents] = useState([]);
    const [vehicles, setVehicles] = useState([]);

    // States for Plan creation
    const [newPlan, setNewPlan] = useState({
        date: new Date().toISOString().split('T')[0],
        area_zone: "",
        order_ids: [],
        orders_count: 0,
        optimized_route: true,
        assigned_agent: "",
        assigned_vehicle: "",
        estimated_distance: "",
        estimated_time: "",
        status: "Planned",
    });

    // Order Detail Modal States
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedOrderDetail, setSelectedOrderDetail] = useState(null);
    const [isFetchingDetail, setIsFetchingDetail] = useState(false);

    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isCalculating, setIsCalculating] = useState(false);

    // Product Consolidation Modal States
    const [showConsolidatedModal, setShowConsolidatedModal] = useState(false);
    const [consolidatedItems, setConsolidatedItems] = useState([]);
    const [isFetchingConsolidated, setIsFetchingConsolidated] = useState(false);

    useEffect(() => {
        fetchResources();
        fetchPendingOrders();
    }, []);

    const fetchResources = async () => {
        try {
            const res = await axios.get("http://localhost:7000/api/deliveryplans/resources", { withCredentials: true });
            setAgents(res.data.agents || []);
            setVehicles(res.data.vehicles || []);
        } catch (err) {
            console.error("Failed to load resources", err);
        }
    };

    const getZoneFromOrder = (order) => {
        let rawAddress = order.shipping_address || order.area || "";
        if (!rawAddress) return "Unknown Zone";
        rawAddress = rawAddress.replace(/\b\d{6}\b/g, '').trim();
        if (rawAddress.length < 20 && !rawAddress.includes(',')) return rawAddress;

        const parts = rawAddress.split(',').map(p => p.trim()).filter(Boolean);
        if (parts.length <= 1) return rawAddress;

        const stateKeywords = [
            "pradesh", "nadu", "bengal", "kerala", "karnataka", "maharashtra", "gujarat",
            "rajasthan", "punjab", "haryana", "bihar", "jharkhand", "odisha", "chhattisgarh",
            "telangana", "assam", "goa", "india", "mp", "up", "ap", "hp", "cg", "rj", "gj", "mh", "delhi"
        ];

        const lastPart = parts[parts.length - 1].toLowerCase();
        const isStateOrCountry = stateKeywords.some(state => lastPart.includes(state)) || lastPart === 'uk';

        let cityIndex = parts.length - 1;
        if (isStateOrCountry && parts.length >= 3) {
            cityIndex = parts.length - 2;
        } else if (isStateOrCountry && parts.length === 2) {
            cityIndex = 0;
        }

        let locality = "";
        let city = "";
        if (cityIndex > 0) {
            locality = parts[cityIndex - 1];
            city = parts[cityIndex];
        } else {
            locality = parts[0];
            city = parts.length > 1 ? parts[1] : parts[0];
        }

        if (locality.includes(':')) locality = locality.split(':').pop().trim();

        const addressPrefixRegex = /^(?:EWS|LIG|MIG|H\.No|Plot|Shop|House NO|Flat|Block|Sector|Phase|Ward)\s*(?:No)?\s*\.?\s*\d+[\/\-A-Za-z0-9]*\s+(.*)/i;
        const match = locality.match(addressPrefixRegex);
        if (match && match[1]) {
            locality = match[1].trim();
        } else {
            const numberPrefixRegex = /^\d+[A-Za-z]?[\/\-]?\d*\s+(.*)/;
            const matchNum = locality.match(numberPrefixRegex);
            if (matchNum && matchNum[1]) locality = matchNum[1].trim();
        }

        locality = locality.toLowerCase().replace(/\b\w/g, s => s.toUpperCase());
        city = city.toLowerCase().replace(/\b\w/g, s => s.toUpperCase());

        return `${locality}, ${city}`;
    };

    const fetchPendingOrders = async () => {
        setIsLoading(true);
        try {
            const res = await axios.get("http://localhost:7000/api/deliveryplans/pending-orders", { withCredentials: true });
            const orders = Array.isArray(res.data) ? res.data : [];

            const ordersWithZones = orders.map(o => ({
                ...o,
                calculatedZone: getZoneFromOrder(o)
            }));
            setPendingOrders(ordersWithZones);

            const areas = [...new Set(ordersWithZones.map(o => o.calculatedZone))].filter(Boolean);
            setAvailableAreas(areas);
        } catch (err) {
            console.error("Failed to load pending orders", err);
        } finally {
            setIsLoading(false);
        }
    };

    // Whenever area changes, filter the orders
    useEffect(() => {
        if (newPlan.area_zone) {
            const filtered = pendingOrders.filter(o => o.calculatedZone === newPlan.area_zone);
            setFilteredOrders(filtered);
        } else {
            setFilteredOrders([]);
        }
    }, [newPlan.area_zone, pendingOrders]);

    const calculateLogistics = async (orderIds) => {
        if (!orderIds || orderIds.length === 0) {
            setNewPlan(prev => ({ ...prev, estimated_distance: "0", estimated_time: "0 mins" }));
            return;
        }
        setIsCalculating(true);
        try {
            const res = await axios.post("http://localhost:7000/api/deliveryplans/calculate-logistics", { order_ids: orderIds }, { withCredentials: true });
            setNewPlan(prev => ({
                ...prev,
                estimated_distance: res.data.estimated_distance,
                estimated_time: res.data.estimated_time
            }));
        } catch (err) {
            console.error("Logistics calculation failed", err);
        } finally {
            setIsCalculating(false);
        }
    };

    const fetchOrderDetails = async (orderId) => {
        setIsFetchingDetail(true);
        setShowDetailModal(true);
        setSelectedOrderDetail(null);
        try {
            const res = await axios.get(`http://localhost:7000/api/orders/${orderId}`, { withCredentials: true });
            setSelectedOrderDetail(res.data.data);
        } catch (err) {
            console.error("Failed to fetch order details", err);
            showErrorToast("Failed to load order details");
            setShowDetailModal(false);
        } finally {
            setIsFetchingDetail(false);
        }
    };

    const handleToggleOrder = (order) => {
        const isSelected = selectedOrders.some(o => String(o.id) === String(order.id));
        let newQueue = [...selectedOrders];

        if (!isSelected) {
            newQueue.push(order);
        } else {
            newQueue = newQueue.filter(o => String(o.id) !== String(order.id));
        }

        setSelectedOrders(newQueue);
        const finalIds = newQueue.map(item => item.id);

        setNewPlan(prev => ({
            ...prev,
            order_ids: finalIds,
            orders_count: finalIds.length
        }));
        calculateLogistics(finalIds);
    };



    const handleSelectAll = (isChecked) => {
        let newQueue = [...selectedOrders];
        const currentZoneAllIds = filteredOrders.map(r => String(r.id));

        if (isChecked) {
            // Add all currently filtered orders that are not already in the queue
            const existingIdsInQueue = newQueue.map(o => String(o.id));
            const toAdd = filteredOrders.filter(o => !existingIdsInQueue.includes(String(o.id)));
            newQueue.push(...toAdd);
        } else {
            // Remove all currently filtered orders from the queue
            newQueue = newQueue.filter(o => !currentZoneAllIds.includes(String(o.id)));
        }

        setSelectedOrders(newQueue);
        const finalIds = newQueue.map(item => item.id);

        setNewPlan(prev => ({
            ...prev,
            order_ids: finalIds,
            orders_count: finalIds.length
        }));
        calculateLogistics(finalIds);
    };

    const handleDragEnd = (event) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = selectedOrders.findIndex((item) => String(item.id) === String(active.id));
            const newIndex = selectedOrders.findIndex((item) => String(item.id) === String(over.id));

            const newArrangedList = arrayMove(selectedOrders, oldIndex, newIndex);
            setSelectedOrders(newArrangedList);

            const arrangedIds = newArrangedList.map(o => o.id);
            setNewPlan(prev => ({
                ...prev,
                order_ids: arrangedIds,
                orders_count: arrangedIds.length
            }));
            calculateLogistics(arrangedIds);
        }
    };

    const handleRemoveOrder = (id) => {
        const newArrangedList = selectedOrders.filter(o => o.id !== id);
        setSelectedOrders(newArrangedList);

        const arrangedIds = newArrangedList.map(o => o.id);
        setNewPlan(prev => ({
            ...prev,
            order_ids: arrangedIds,
            orders_count: arrangedIds.length
        }));
        calculateLogistics(arrangedIds);
    };

    const handleViewConsolidated = async () => {
        if (selectedOrders.length === 0) return;
        setIsFetchingConsolidated(true);
        setShowConsolidatedModal(true);
        setConsolidatedItems([]);

        try {
            const promises = selectedOrders.map(order =>
                axios.get(`http://localhost:7000/api/orders/${order.id}`, { withCredentials: true })
            );

            const responses = await Promise.all(promises);
            const allItems = [];

            responses.forEach(res => {
                const orderDetail = res.data.data;
                if (orderDetail && orderDetail.items) {
                    allItems.push(...orderDetail.items);
                }
            });

            const consolidated = allItems.reduce((acc, item) => {
                const key = item.product_code || item.product_name;
                if (!acc[key]) {
                    acc[key] = {
                        product_name: item.product_name,
                        product_code: item.product_code,
                        quantity: 0,
                    };
                }
                acc[key].quantity += Number(item.quantity) || 0;
                return acc;
            }, {});

            setConsolidatedItems(Object.values(consolidated));
        } catch (err) {
            console.error("Failed to fetch consolidated items", err);
            showErrorToast("Failed to consolidate products");
            setShowConsolidatedModal(false);
        } finally {
            setIsFetchingConsolidated(false);
        }
    };

    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: {
                distance: 10,
            },
        }),
        useSensor(TouchSensor, {
            activationConstraint: {
                delay: 250,
                tolerance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );


    const handleCreatePlan = async () => {
        if (!newPlan.date) return showErrorToast("Please select a Date.");
        if (!newPlan.area_zone) return showErrorToast("Please select an Area/Zone.");
        if (newPlan.order_ids.length === 0) return showErrorToast("Please select at least one Order.");
        if (!newPlan.assigned_agent) return showErrorToast("Please assign a Delivery Agent.");

        setIsSubmitting(true);
        try {
            const payload = {
                ...newPlan,
                orders_count: Number(newPlan.orders_count),
                estimated_distance: Number(newPlan.estimated_distance || 0),
                order_ids: newPlan.order_ids // These are now sequenced based on drag-and-drop
            };
            await axios.post("http://localhost:7000/api/deliveryplans/create", payload, { withCredentials: true });
            showSuccessToast("Delivery plan added successfully!");
            navigate("/DeliveryPlans"); // Redirect back to list
        } catch (err) {
            showErrorToast("Failed to add delivery plan");
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isAllCurrentZoneSelected = filteredOrders.length > 0 && filteredOrders.every(o => selectedOrders.some(so => String(so.id) === String(o.id)));

    const columns = [
        {
            name: (
                <div
                    onClick={(e) => {
                        e.stopPropagation();
                        handleSelectAll(!isAllCurrentZoneSelected);
                    }}
                    className="form-check d-flex justify-content-center w-100 mb-0"
                    style={{ cursor: 'pointer' }}
                >
                    <input
                        type="checkbox"
                        className="form-check-input mt-0"
                        checked={isAllCurrentZoneSelected}
                        onChange={() => { }} // Controlled by parent div click
                        style={{ width: '20px', height: '20px', cursor: 'pointer', border: '2px solid #cbd5e1' }}
                    />
                </div>
            ),
            width: "60px",
            cell: row => {
                const isSelected = selectedOrders.some(o => String(o.id) === String(row.id));
                return (
                    <div className="form-check d-flex justify-content-center w-100 mb-0" onClick={(e) => { e.stopPropagation(); handleToggleOrder(row); }}>
                        <input
                            type="checkbox"
                            className="form-check-input mt-0"
                            checked={isSelected}
                            onChange={() => { }} // dummy to avoid react warning, handleToggleOrder handles logic
                            style={{ width: '20px', height: '20px', cursor: 'pointer', border: '2px solid #cbd5e1' }}
                        />
                    </div>
                );
            }
        },
        {
            name: "Order / Customer",
            width: "230px",
            cell: row => (
                <div onClick={(e) => { e.stopPropagation(); fetchOrderDetails(row.id); }} style={{ cursor: 'pointer' }}>
                    <div className="d-flex align-items-center mb-1">
                        <span className="fw-bold text-primary">#{row.order_uid || row.id}</span>
                        <span className={`badge mini-chip ms-2 badge-soft-${row.plan_context === 'RE-DELIVERY' ? 'danger' : row.plan_context === 'RE-ATTEMPT' ? 'warning' : 'success'}`}>
                            {row.plan_context || 'NEW'}
                        </span>
                    </div>
                    <strong className="d-block">{row.customer_name}</strong>
                </div>
            )
        },
        {
            name: "Address",
            cell: row => (
                <div onClick={(e) => { e.stopPropagation(); fetchOrderDetails(row.id); }} style={{ cursor: 'pointer' }}>
                    <div className="text-wrap lh-sm" style={{ fontSize: '12px' }}>{row.shipping_address || row.area}</div>
                    {row.display_reason && (
                        <span className="text-danger d-block mt-1" style={{ fontSize: '11px' }}>
                            Reason: {row.display_reason}
                        </span>
                    )}
                    {!row.display_reason && row.plan_context === 'RE-ATTEMPT' && (
                        <span className="text-danger d-block mt-1" style={{ fontSize: '11px' }}>
                            Reason: Previous attempt failed
                        </span>
                    )}
                </div>
            )
        },
        {
            name: "Action",
            width: "80px",
            cell: row => (
                <button
                    className="btn btn-sm btn-light text-primary"
                    onClick={(e) => { e.stopPropagation(); fetchOrderDetails(row.id); }}
                    title="View Details"
                >
                    <i className="isax isax-eye"></i>
                </button>
            )
        }
    ];

    const totalShops = selectedOrders.length;
    const totalProducts = selectedOrders.reduce((sum, order) => sum + (Number(order.quantity) || 0), 0);

    return (
        <div className="page-wrapper">
            <style>
                {`
                    .mini-chip {
                        font-size: 9px;
                        padding: 2px 6px;
                        font-weight: 700;
                        text-transform: uppercase;
                        letter-spacing: 0.5px;
                        border-radius: 4px;
                        display: inline-block;
                    }
                    .btn-soft-primary {
                        background-color: rgba(59, 130, 246, 0.1);
                        color: #3b82f6;
                        transition: all 0.2s ease;
                    }
                    .btn-soft-primary:hover {
                        background-color: #3b82f6;
                        color: white !important;
                    }
                    .product-pill {
                        background: #f8fafc;
                        border: 1px solid #e2e8f0;
                        border-radius: 12px;
                        padding: 12px 16px;
                        transition: all 0.2s ease;
                    }
                    .product-pill:hover {
                        border-color: #3b82f6;
                        background: #fff;
                        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
                    }
                `}
            </style>
            <div className="content">
                {/* Page Header */}
                <div className="d-flex align-items-center justify-content-between mb-4">
                    <div className="d-flex align-items-center mb-4 pb-2 border-bottom">
                        <button className="btn btn-icon btn-light border-0 shadow-sm d-flex align-items-center justify-content-center me-3" onClick={() => navigate(-1)} style={{ width: '40px', height: '40px', borderRadius: '50%' }}>
                            <i className="isax isax-arrow-left-2 text-dark" style={{ fontSize: '24px' }}></i>
                        </button>
                        <div>
                            <h4 className="mb-1 fw-bold text-dark">Create Day Plan</h4>
                            <small className="text-muted">AI-assisted logistics & route sequencing</small>
                        </div>
                    </div>
                    <button
                        className="btn btn-primary btn-lg d-flex align-items-center shadow-sm"
                        onClick={handleCreatePlan}
                        disabled={isSubmitting || isCalculating || newPlan.order_ids.length === 0}
                    >
                        {isSubmitting ? (
                            <span className="spinner-border spinner-border-sm me-2"></span>
                        ) : (
                            <i className="isax isax-tick-circle me-2"></i>
                        )}
                        Save & Publish Plan
                    </button>
                </div>

                <div>
                    {/* TOP LAYER: Plan Settings */}
                    <div className="card shadow-sm border-0 mb-4">
                        <div className="card-header bg-white border-bottom">
                            <h5 className="card-title mb-0"><i className="isax isax-setting-2 me-2"></i>Day Plan Configuration</h5>
                        </div>
                        <div className="card-body">
                            <div className="row g-4">
                                <div className="col-lg-8">
                                    <div className="row g-4">
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold">Plan Date</label>
                                            <input
                                                type="date"
                                                className="form-control"
                                                value={newPlan.date}
                                                onChange={(e) => setNewPlan({ ...newPlan, date: e.target.value })}
                                                style={{ height: '38px', borderRadius: '8px', borderColor: '#dee2e6', fontSize: '14px', padding: '0 12px' }}
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold">Delivery Zone</label>
                                            <Select
                                                options={availableAreas.map(area => ({ value: area, label: area }))}
                                                value={newPlan.area_zone ? { value: newPlan.area_zone, label: newPlan.area_zone } : null}
                                                onChange={(opt) => setNewPlan({ ...newPlan, area_zone: opt ? opt.value : '' })}
                                                placeholder="Search or select a zone..."
                                                isClearable
                                                isLoading={isLoading}
                                                noOptionsMessage={() => "No zones found"}
                                                styles={{
                                                    control: (base, state) => ({
                                                        ...base,
                                                        minHeight: '38px',
                                                        borderColor: state.isFocused ? '#3b82f6' : '#dee2e6',
                                                        boxShadow: state.isFocused ? '0 0 0 0.2rem rgba(59,130,246,0.15)' : 'none',
                                                        borderRadius: '8px',
                                                        fontSize: '14px',
                                                        '&:hover': { borderColor: '#3b82f6' }
                                                    }),
                                                    option: (base, state) => ({
                                                        ...base,
                                                        backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#eff6ff' : '#fff',
                                                        color: state.isSelected ? '#fff' : '#1a1a2e',
                                                        fontSize: '14px',
                                                    }),
                                                    placeholder: (base) => ({ ...base, color: '#9ca3af', fontSize: '14px' }),
                                                }}
                                            />
                                        </div>

                                        <div className="col-md-6">
                                            <label className="form-label fw-bold">Assign Delivery Agent</label>
                                            <Select
                                                options={agents.map(a => ({ value: a.id, name: a.name, agent_id: a.id }))}
                                                value={newPlan.assigned_agent ? { value: newPlan.assigned_agent, name: agents.find(x => String(x.id) === String(newPlan.assigned_agent))?.name || '', agent_id: newPlan.assigned_agent } : null}
                                                onChange={(opt) => setNewPlan({ ...newPlan, assigned_agent: opt ? opt.value : '' })}
                                                formatOptionLabel={(option) => (
                                                    <div className="d-flex align-items-center justify-content-between">
                                                        <span>{option.name}</span>
                                                        <span className="badge bg-light text-secondary border px-2 py-1 ms-2" style={{ fontSize: '11px' }}>
                                                            {option.agent_id}
                                                        </span>
                                                    </div>
                                                )}
                                                filterOption={(candidate, input) => {
                                                    if (input) {
                                                        return candidate.data.name.toLowerCase().includes(input.toLowerCase()) || candidate.data.agent_id.toLowerCase().includes(input.toLowerCase());
                                                    }
                                                    return true;
                                                }}
                                                placeholder="Search or select agent..."
                                                isClearable
                                                noOptionsMessage={() => "No agents found"}
                                                styles={{
                                                    control: (base, state) => ({
                                                        ...base,
                                                        minHeight: '38px',
                                                        borderColor: state.isFocused ? '#3b82f6' : '#dee2e6',
                                                        boxShadow: state.isFocused ? '0 0 0 0.2rem rgba(59,130,246,0.15)' : 'none',
                                                        borderRadius: '8px',
                                                        fontSize: '14px',
                                                        '&:hover': { borderColor: '#3b82f6' }
                                                    }),
                                                    option: (base, state) => ({
                                                        ...base,
                                                        backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#eff6ff' : '#fff',
                                                        color: state.isSelected ? '#fff' : '#1a1a2e',
                                                        fontSize: '14px',
                                                    }),
                                                    placeholder: (base) => ({ ...base, color: '#9ca3af', fontSize: '14px' }),
                                                }}
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label fw-bold">Assign Vehicle (Optional)</label>
                                            <Select
                                                options={vehicles.map(v => ({ value: v.id, label: `${v.vehicle_number} (${v.type})` }))}
                                                value={newPlan.assigned_vehicle ? { value: newPlan.assigned_vehicle, label: (() => { const v = vehicles.find(v => String(v.id) === String(newPlan.assigned_vehicle)); return v ? `${v.vehicle_number} (${v.type})` : ''; })() } : null}
                                                onChange={(opt) => setNewPlan({ ...newPlan, assigned_vehicle: opt ? opt.value : '' })}
                                                placeholder="Search or select vehicle..."
                                                isClearable
                                                noOptionsMessage={() => "No vehicles found"}
                                                styles={{
                                                    control: (base, state) => ({
                                                        ...base,
                                                        minHeight: '38px',
                                                        borderColor: state.isFocused ? '#3b82f6' : '#dee2e6',
                                                        boxShadow: state.isFocused ? '0 0 0 0.2rem rgba(59,130,246,0.15)' : 'none',
                                                        borderRadius: '8px',
                                                        fontSize: '14px',
                                                        '&:hover': { borderColor: '#3b82f6' }
                                                    }),
                                                    option: (base, state) => ({
                                                        ...base,
                                                        backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#eff6ff' : '#fff',
                                                        color: state.isSelected ? '#fff' : '#1a1a2e',
                                                        fontSize: '14px',
                                                    }),
                                                    placeholder: (base) => ({ ...base, color: '#9ca3af', fontSize: '14px' }),
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="col-lg-4 border-start ps-4">
                                    <p className="mb-3 text-uppercase fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.5px', color: '#6b7280' }}>Plan Statistics</p>
                                    <div className="row g-3 align-items-stretch">
                                        {/* Total Shops Card */}
                                        <div className="col-6">
                                            <div className="position-relative overflow-hidden h-100" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '16px' }}>
                                                <div style={{ position: 'absolute', top: 0, right: 0, width: '60px', height: '60px', background: 'rgba(100,116,139,0.08)', borderRadius: '0 16px 0 100%' }} />
                                                <p className="mb-1 text-uppercase fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.5px', color: '#6b7280' }}>Shops</p>
                                                <h3 className="mb-2 fw-bold" style={{ fontSize: '28px', color: '#1a1a2e', lineHeight: 1.2 }}>{totalShops}</h3>
                                                <div className="d-flex align-items-center justify-content-center position-absolute" style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #64748b 0%, #475569 100%)', top: '12px', right: '12px', boxShadow: '0 4px 12px rgba(100,116,139,0.3)' }}>
                                                    <i className="isax isax-shop" style={{ fontSize: '18px', color: '#fff' }}></i>
                                                </div>
                                                <span style={{ fontSize: '12px', color: '#9ca3af' }}>Selected</span>
                                            </div>
                                        </div>
                                        {/* Total Units Card */}
                                        <div className="col-6">
                                            <div className="position-relative overflow-hidden h-100" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '16px', padding: '16px' }}>
                                                <div style={{ position: 'absolute', top: 0, right: 0, width: '60px', height: '60px', background: 'rgba(79,172,254,0.08)', borderRadius: '0 16px 0 100%' }} />
                                                <p className="mb-1 text-uppercase fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.5px', color: '#6b7280' }}>Units</p>
                                                <h3 className="mb-2 fw-bold" style={{ fontSize: '28px', color: '#1a1a2e', lineHeight: 1.2 }}>{totalProducts}</h3>
                                                <div className="d-flex align-items-center justify-content-center position-absolute" style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', top: '12px', right: '12px', boxShadow: '0 4px 12px rgba(79,172,254,0.3)' }}>
                                                    <i className="isax isax-box" style={{ fontSize: '18px', color: '#fff' }}></i>
                                                </div>
                                                <button
                                                    onClick={handleViewConsolidated}
                                                    disabled={totalProducts === 0}
                                                    style={{ fontSize: '11px', fontWeight: 600, color: '#4facfe', background: 'rgba(79,172,254,0.1)', border: '1px solid rgba(79,172,254,0.25)', borderRadius: '6px', padding: '2px 10px', cursor: totalProducts === 0 ? 'not-allowed' : 'pointer', opacity: totalProducts === 0 ? 0.4 : 1, transition: 'all 0.2s' }}
                                                >
                                                    View
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* BOTTOM LAYER: Table & Sequence DND */}
                    {!newPlan.area_zone ? (
                        <div className="card shadow-sm border-0">
                            <div className="card-body p-5 text-center">
                                <i className="isax isax-box-search fs-1 text-muted mb-3 opacity-50" ></i>
                                <h5 className="text-muted">Please select a Delivery Zone above.</h5>
                                <p className="text-muted small">Orders will appear here once you pick a specific zone.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="row g-4">
                            {/* Left Panel: Data Grid */}
                            <div className="col-lg-7 col-md-12">
                                <div className="card shadow-sm border-0 h-100">
                                    <div className="card-header bg-white border-bottom d-flex align-items-center justify-content-between">
                                        <h5 className="card-title mb-0">
                                            <i className="isax isax-box-1 me-2"></i>
                                            1. Select Orders from Zone
                                        </h5>
                                    </div>
                                    <div className="card-body p-0">
                                        <div className="p-3" style={{ maxHeight: '700px', overflowY: 'auto' }}>
                                            <DataTable
                                                columns={columns}
                                                data={filteredOrders}
                                                onRowClicked={handleToggleOrder}
                                                pointerOnHover
                                                pagination
                                                highlightOnHover
                                                progressPending={isLoading}
                                                customStyles={{
                                                    headRow: { style: { backgroundColor: '#f8f9fa', fontWeight: 'bold' } },
                                                    rows: { style: { minHeight: '60px', cursor: 'pointer' } }
                                                }}
                                                noDataComponent={<div className="p-4 text-center text-muted">No pending orders found for this zone.</div>}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Panel: Sequence Arranger */}
                            <div className="col-lg-5 col-md-12">
                                <div className="card shadow-sm border-0 h-100 bg-light">
                                    <div className="card-header bg-white border-bottom d-flex justify-content-between align-items-center">
                                        <h5 className="card-title mb-0 text-primary">
                                            2. Arrange Delivery Sequence
                                        </h5>
                                        <span className="badge bg-primary rounded-pill">{selectedOrders.length}</span>
                                    </div>
                                    <div className="card-body p-3" style={{ maxHeight: '700px', overflowY: 'auto' }}>
                                        {selectedOrders.length === 0 ? (
                                            <div className="text-center p-5 bg-white rounded border border-dashed">
                                                <i className="isax isax-box-search fs-1 text-muted mb-3 opacity-50"></i>
                                                <h6 className="text-muted">No Orders Selected</h6>
                                                <p className="small text-muted mb-0">Select orders from the left table to add them to your delivery sequence route.</p>
                                            </div>
                                        ) : (
                                            <DndContext
                                                sensors={sensors}
                                                collisionDetection={closestCenter}
                                                onDragEnd={handleDragEnd}
                                            >
                                                <SortableContext
                                                    items={selectedOrders.map(o => String(o.id))}
                                                    strategy={verticalListSortingStrategy}
                                                >
                                                    {selectedOrders.map((order, index) => (
                                                        <SortableItem
                                                            key={String(order.id)}
                                                            id={String(order.id)}
                                                            index={index}
                                                            order={order}
                                                            onRemove={handleRemoveOrder}
                                                        />
                                                    ))}
                                                </SortableContext>
                                            </DndContext>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ORDER DETAILS MODAL */}
            {showDetailModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }} onClick={() => setShowDetailModal(false)}>
                    <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
                            <div className="modal-header border-bottom-0 pb-0">
                                <h5 className="modal-title fw-bold">Order Details</h5>
                                <button type="button" className="btn-close" onClick={() => setShowDetailModal(false)}></button>
                            </div>
                            <div className="modal-body p-4">
                                {isFetchingDetail ? (
                                    <div className="text-center py-5">
                                        <div className="spinner-border text-primary mb-3"></div>
                                        <p className="text-muted">Loading specific order items...</p>
                                    </div>
                                ) : selectedOrderDetail ? (
                                    <>
                                        <div className="row mb-4 bg-light rounded p-3 g-3">
                                            <div className="col-md-6">
                                                <small className="text-muted d-block font-xs text-uppercase fw-bold">Customer Info</small>
                                                <h6 className="mb-1 mt-1">{selectedOrderDetail.customer_name}</h6>
                                                <div className="mb-1"><i className="isax isax-call-calling me-2 text-primary"></i>{selectedOrderDetail.wa_phone}</div>
                                                <div className="small text-muted"><i className="isax isax-location me-2"></i>{selectedOrderDetail.shipping_address}</div>
                                            </div>
                                            <div className="col-md-6 border-md-start">
                                                <small className="text-muted d-block font-xs text-uppercase fw-bold">Order Summary</small>
                                                <div className="d-flex justify-content-between mt-2">
                                                    <span>Order ID:</span>
                                                    <span className="fw-bold">#{selectedOrderDetail.order_uid || selectedOrderDetail.id}</span>
                                                </div>
                                                <div className="d-flex justify-content-between">
                                                    <span>Status:</span>
                                                    {(() => {
                                                        const ctx = selectedOrderDetail.plan_context;
                                                        const isReDelivery = selectedOrderDetail.is_re_delivery;
                                                        if (isReDelivery || ctx === 'RE-DELIVERY') {
                                                            return <span className="badge" style={{ background: '#fff3cd', color: '#92400e', fontSize: '11px' }}>RE-DELIVERY</span>;
                                                        } else if (ctx === 'RE-ATTEMPT') {
                                                            return <span className="badge" style={{ background: '#fee2e2', color: '#b91c1c', fontSize: '11px' }}>RE-ATTEMPT</span>;
                                                        } else {
                                                            const s = selectedOrderDetail.status || '';
                                                            const color = s === 'Cancelled' ? 'danger' : s === 'Returned' ? 'warning' : 'success';
                                                            return <span className={`badge badge-soft-${color}`}>{s}</span>;
                                                        }
                                                    })()}
                                                </div>
                                                <div className="d-flex justify-content-between mt-2 border-top pt-2">
                                                    <span className="fw-bold">Total Amount:</span>
                                                    <h5 className="mb-0 text-primary fw-bold">₹{selectedOrderDetail.total}</h5>
                                                </div>
                                            </div>
                                        </div>

                                        {selectedOrderDetail.is_re_delivery && (
                                            <div className="alert alert-soft-warning border-warning border-opacity-25 d-flex mb-4">
                                                <i className="isax isax-info-circle fs-5 me-2 mt-1"></i>
                                                <div>
                                                    <div className="fw-bold text-warning-emphasis">Partial Re-Delivery Order</div>
                                                    <div className="small text-muted">
                                                        This order was previously returned with reason: <span className="text-uppercase fw-bold text-dark">{selectedOrderDetail.return_reason || "Not specified"}</span>.
                                                        Only the returned items listed immediately below are being re-assigned for delivery.
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {selectedOrderDetail.plan_context === 'RE-ATTEMPT' && selectedOrderDetail.display_reason && (
                                            <div className="alert d-flex mb-4" style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '10px' }}>
                                                <i className="isax isax-refresh-circle fs-5 me-2 mt-1" style={{ color: '#ef4444' }}></i>
                                                <div>
                                                    <div className="fw-bold" style={{ color: '#b91c1c' }}>Re-Attempt Delivery</div>
                                                    <div className="small text-muted">
                                                        Previous delivery attempt failed — Reason: <span className="text-uppercase fw-bold text-dark">{selectedOrderDetail.display_reason}</span>.
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Current Delivery Items (Returned Items for Re-delivery, or Original for New) */}
                                        <h6 className={`fw-bold mb-3 d-flex align-items-center ${selectedOrderDetail.is_re_delivery ? 'text-danger' : 'text-primary'}`}>
                                            <i className={`isax ${selectedOrderDetail.is_re_delivery ? 'isax-refresh' : 'isax-box'} me-2`}></i>
                                            {selectedOrderDetail.is_re_delivery ? "Items to be Re-Delivered" : "Order Items"} ({selectedOrderDetail.items?.length || 0})
                                        </h6>

                                        <div className="table-responsive rounded border mb-4">
                                            <table className="table table-hover mb-0 align-middle">
                                                <thead className="bg-light">
                                                    <tr>
                                                        <th className="ps-3">Product Name</th>
                                                        <th className="text-center">Rate</th>
                                                        <th className="text-center">Qty</th>
                                                        <th className="text-end pe-3">Subtotal</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {selectedOrderDetail.items?.map((item, idx) => (
                                                        <tr key={idx}>
                                                            <td className="ps-3 py-3">
                                                                <div className="fw-bold">{item.product_name}</div>
                                                                <small className="text-muted">{item.product_code}</small>
                                                            </td>
                                                            <td className="text-center">₹{item.unit_price}</td>
                                                            <td className="text-center">
                                                                <span className="badge bg-light text-dark border">{item.quantity} units</span>
                                                            </td>
                                                            <td className="text-end pe-3 fw-bold">₹{item.line_total}</td>
                                                        </tr>
                                                    ))}
                                                    {(!selectedOrderDetail.items || selectedOrderDetail.items.length === 0) && (
                                                        <tr>
                                                            <td colSpan="4" className="text-center py-4 text-muted">No items found in this order.</td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                                <tfoot className="bg-light fw-bold">
                                                    <tr>
                                                        <td colSpan="3" className="text-end ps-3">
                                                            {selectedOrderDetail.is_re_delivery ? "Total for Re-delivery" : "Total Payable"}
                                                        </td>
                                                        <td className="text-end pe-3 text-primary">₹{selectedOrderDetail.items?.reduce((sum, it) => sum + Number(it.line_total), 0) || selectedOrderDetail.total}</td>
                                                    </tr>
                                                </tfoot>
                                            </table>
                                        </div>

                                        {/* Original Items Section (Only for Re-delivery) */}
                                        {selectedOrderDetail.is_re_delivery && selectedOrderDetail.original_items?.length > 0 && (
                                            <>
                                                <h6 className="fw-bold mb-3 mt-4 d-flex align-items-center text-muted">
                                                    <i className="isax isax-archive-book me-2"></i>
                                                    Actual / Original Order (Full History)
                                                </h6>
                                                <div className="table-responsive rounded border" style={{ opacity: 0.85 }}>
                                                    <table className="table table-sm table-hover mb-0 align-middle">
                                                        <thead className="bg-light">
                                                            <tr style={{ fontSize: '11px' }}>
                                                                <th className="ps-3">Product</th>
                                                                <th className="text-center">Rate</th>
                                                                <th className="text-center">Qty</th>
                                                                <th className="text-end pe-3">Subtotal</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody style={{ fontSize: '12px' }}>
                                                            {selectedOrderDetail.original_items.map((item, idx) => (
                                                                <tr key={idx}>
                                                                    <td className="ps-3 py-2">
                                                                        <div className="fw-bold">{item.product_name}</div>
                                                                        <small className="text-muted">{item.product_code}</small>
                                                                    </td>
                                                                    <td className="text-center">₹{item.unit_price}</td>
                                                                    <td className="text-center">{item.quantity}</td>
                                                                    <td className="text-end pe-3">₹{item.line_total}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                        <tfoot className="bg-light-subtle fw-bold" style={{ fontSize: '12px' }}>
                                                            <tr>
                                                                <td colSpan="3" className="text-end ps-3">Original Order Total</td>
                                                                <td className="text-end pe-3">₹{selectedOrderDetail.total}</td>
                                                            </tr>
                                                        </tfoot>
                                                    </table>
                                                </div>
                                            </>
                                        )}
                                    </>
                                ) : (
                                    <div className="text-center py-5">
                                        <h5 className="text-danger">Failed to load order information.</h5>
                                    </div>
                                )}
                            </div>
                            <div className="modal-footer border-top-0 pt-0">
                                <button className="btn btn-primary px-4" onClick={() => setShowDetailModal(false)}>Close Window</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* PRODUCT CONSOLIDATION MODAL */}
            {showConsolidatedModal && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1100 }} onClick={() => setShowConsolidatedModal(false)}>
                    <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content border-0 shadow-lg" style={{ borderRadius: '16px' }}>
                            <div className="modal-header border-bottom-0 pb-0">
                                <div>
                                    <h5 className="modal-title fw-bold">Product Breakdown</h5>
                                    <small className="text-muted">Consolidated loading list across {selectedOrders.length} selected order(s)</small>
                                </div>
                                <button type="button" className="btn-close" onClick={() => setShowConsolidatedModal(false)}></button>
                            </div>
                            <div className="modal-body p-4">
                                {isFetchingConsolidated ? (
                                    <div className="text-center py-5">
                                        <div className="spinner-border text-primary mb-3"></div>
                                        <p className="text-muted">Aggregating product data...</p>
                                    </div>
                                ) : consolidatedItems.length > 0 ? (
                                    <div className="table-responsive rounded border">
                                        <table className="table table-hover mb-0 align-middle">
                                            <thead className="bg-light">
                                                <tr>
                                                    <th className="ps-3">#</th>
                                                    <th>Product</th>
                                                    <th className="text-center">Total Qty</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {consolidatedItems.map((item, idx) => (
                                                    <tr key={idx}>
                                                        <td className="ps-3 text-muted fw-bold">{idx + 1}</td>
                                                        <td className="py-3">
                                                            <div className="fw-bold">{item.product_name}</div>
                                                            <small className="text-muted">{item.product_code}</small>
                                                        </td>
                                                        <td className="text-center">
                                                            <span className="badge bg-primary rounded-pill px-3">{item.quantity} units</span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot className="bg-light fw-bold">
                                                <tr>
                                                    <td colSpan="2" className="text-end ps-3">Total</td>
                                                    <td className="text-center">
                                                        <span className="badge bg-dark rounded-pill px-3">
                                                            {consolidatedItems.reduce((sum, i) => sum + i.quantity, 0)} units
                                                        </span>
                                                    </td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center py-5">
                                        <i className="isax isax-box-remove fs-1 text-muted mb-3 opacity-50"></i>
                                        <p className="text-muted fw-bold">No products to display.</p>
                                    </div>
                                )}
                            </div>

                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CreateDeliveryPlan;
