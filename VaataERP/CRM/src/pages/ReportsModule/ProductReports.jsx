import React, { useState, useMemo, useEffect } from "react";
import axios from "axios";
import DataTable from "react-data-table-component";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import {
    BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, Legend,
    ResponsiveContainer, Sector, CartesianGrid,
} from "recharts";

// Chart colors
const COLORS = ["#667eea", "#11998e", "#f093fb", "#eb3349", "#4facfe", "#43e97b", "#fa709a", "#a18cd1"];
const PIE_COLORS = ["#22C55E", "#F59E0B", "#EF4444", "#8B5CF6", "#3B82F6", "#EC4899"];

const ProductReports = () => {
    const [activeTab, setActiveTab] = useState("overview");

    // Products Data State
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filter States
    const [searchText, setSearchText] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [stockFilter, setStockFilter] = useState("all"); // all, inStock, lowStock, outOfStock
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");

    // Modal State
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [showProductModal, setShowProductModal] = useState(false);
    const [productModalLoading, setProductModalLoading] = useState(false);
    const [productPerformance, setProductPerformance] = useState(null);
    const [customerPurchases, setCustomerPurchases] = useState([]);

    // Chart Filter States
    const [pieChartFilter, setPieChartFilter] = useState("category");
    const [pieDropdownOpen, setPieDropdownOpen] = useState(false);
    const [barChartFilter, setBarChartFilter] = useState("Monthly");
    const [barDropdownOpen, setBarDropdownOpen] = useState(false);

    const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';

    // Fetch Products
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                setLoading(true);
                const res = await axios.get("http://localhost:7000/api/products/get", { withCredentials: true });
                if (Array.isArray(res.data)) {
                    setProducts(res.data);
                }
            } catch (err) {
                console.error("Error fetching products:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchProducts();
    }, []);

    // Fetch Categories
    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await axios.get("http://localhost:7000/api/category/get", { withCredentials: true });
                if (Array.isArray(res.data)) {
                    setCategories(res.data);
                }
            } catch (err) {
                console.error("Error fetching categories:", err);
            }
        };
        fetchCategories();
    }, []);

    // Fetch Orders for sales data
    useEffect(() => {
        const fetchOrders = async () => {
            try {
                const res = await axios.get("http://localhost:7000/api/orders/get", { withCredentials: true });
                if (Array.isArray(res.data)) {
                    setOrders(res.data);
                }
            } catch (err) {
                console.error("Error fetching orders:", err);
            }
        };
        fetchOrders();
    }, []);

    // Lock body scroll when modal is open
    useEffect(() => {
        if (showProductModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [showProductModal]);

    // ============ COMPUTED STATS ============
    const reportStats = useMemo(() => {
        const totalProducts = products.length;
        const activeProducts = products.filter(p => p.is_active === 1).length;
        const outOfStock = products.filter(p => p.stock_quantity === 0 || p.stock_quantity === null).length;
        const lowStock = products.filter(p => p.stock_quantity > 0 && p.stock_quantity < 10).length;
        const inStock = products.filter(p => p.stock_quantity >= 10).length;

        // Total stock value
        const totalStockValue = products.reduce((sum, p) => {
            return sum + ((p.selling_price || 0) * (p.stock_quantity || 0));
        }, 0);

        // Products by category
        const byCategory = {};
        products.forEach(p => {
            const cat = p.category_name || "Uncategorized";
            if (!byCategory[cat]) byCategory[cat] = { name: cat, count: 0, value: 0 };
            byCategory[cat].count++;
            byCategory[cat].value += (p.selling_price || 0) * (p.stock_quantity || 0);
        });

        // Best seller (most stock moved - from orders if available)
        const bestSeller = products.reduce((best, p) => {
            if (!best || (p.stock_quantity || 0) > (best.stock_quantity || 0)) return p;
            return best;
        }, null);

        return {
            totalProducts,
            activeProducts,
            outOfStock,
            lowStock,
            inStock,
            totalStockValue,
            byCategory: Object.values(byCategory),
            bestSeller
        };
    }, [products]);

    // ============ FILTERED DATA ============
    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            // Search filter
            const searchMatch = searchText === "" ||
                (p.product_name?.toLowerCase().includes(searchText.toLowerCase())) ||
                (p.product_code?.toLowerCase().includes(searchText.toLowerCase())) ||
                (p.brand_name?.toLowerCase().includes(searchText.toLowerCase()));

            // Category filter
            const categoryMatch = categoryFilter === "" || p.category_name === categoryFilter;

            // Stock filter
            let stockMatch = true;
            if (stockFilter === "outOfStock") stockMatch = p.stock_quantity === 0 || p.stock_quantity === null;
            else if (stockFilter === "lowStock") stockMatch = p.stock_quantity > 0 && p.stock_quantity < 10;
            else if (stockFilter === "inStock") stockMatch = p.stock_quantity >= 10;

            return searchMatch && categoryMatch && stockMatch;
        });
    }, [products, searchText, categoryFilter, stockFilter]);

    // ============ CHART DATA ============
    const pieData = useMemo(() => {
        if (pieChartFilter === "category") {
            return reportStats.byCategory.map((cat, idx) => ({
                name: cat.name,
                value: cat.count,
                color: PIE_COLORS[idx % PIE_COLORS.length]
            }));
        } else if (pieChartFilter === "stock") {
            return [
                { name: "In Stock", value: reportStats.inStock, color: "#22C55E" },
                { name: "Low Stock", value: reportStats.lowStock, color: "#F59E0B" },
                { name: "Out of Stock", value: reportStats.outOfStock, color: "#EF4444" },
            ].filter(item => item.value > 0);
        }
        return [];
    }, [reportStats, pieChartFilter]);

    // Top Selling Products (by stock value for now, can be orders later)
    const topSellingProducts = useMemo(() => {
        return [...products]
            .sort((a, b) => ((b.selling_price || 0) * (b.stock_quantity || 0)) - ((a.selling_price || 0) * (a.stock_quantity || 0)))
            .slice(0, 10)
            .map(p => ({
                name: p.product_name?.substring(0, 20) + (p.product_name?.length > 20 ? "..." : ""),
                value: (p.selling_price || 0) * (p.stock_quantity || 0),
                stock: p.stock_quantity || 0,
                price: p.selling_price || 0
            }));
    }, [products]);

    // ============ HELPER FUNCTIONS ============
    const getProductImage = (product) => {
        if (!product?.product_images || product.product_images === "") {
            return "assets/img/placeholder-product.png";
        }
        return `${SERVER_URL}/uploads/products/${product.product_images}?t=${new Date().getTime()}`;
    };

    const openProductModal = async (product) => {
        setSelectedProduct(product);
        setShowProductModal(true);
        setProductModalLoading(true);

        try {
            // Calculate performance from orders
            const productOrders = orders.filter(order =>
                order.items?.some(item => item.product_code === product.product_code)
            );

            // Get customer purchases for this product
            const customerData = {};
            productOrders.forEach(order => {
                const customerKey = order.customer_name || order.phone || 'Unknown';
                const productItem = order.items?.find(item => item.product_code === product.product_code);
                if (productItem) {
                    if (!customerData[customerKey]) {
                        customerData[customerKey] = {
                            customer_name: order.customer_name || 'Unknown',
                            phone: order.phone || '—',
                            total_quantity: 0,
                            total_amount: 0,
                            order_count: 0,
                            last_order_date: order.order_date || order.created_at
                        };
                    }
                    customerData[customerKey].total_quantity += parseInt(productItem.quantity || 0);
                    customerData[customerKey].total_amount += parseFloat(productItem.quantity || 0) * parseFloat(productItem.unit_price || product.selling_price || 0);
                    customerData[customerKey].order_count += 1;
                    if (order.order_date > customerData[customerKey].last_order_date) {
                        customerData[customerKey].last_order_date = order.order_date;
                    }
                }
            });

            setCustomerPurchases(Object.values(customerData).sort((a, b) => b.total_quantity - a.total_quantity));

            // Calculate performance metrics
            const totalQtySold = Object.values(customerData).reduce((sum, c) => sum + c.total_quantity, 0);
            const totalRevenue = Object.values(customerData).reduce((sum, c) => sum + c.total_amount, 0);

            setProductPerformance({
                totalOrders: productOrders.length,
                totalQtySold,
                totalRevenue,
                avgOrderValue: productOrders.length > 0 ? totalRevenue / productOrders.length : 0,
                uniqueCustomers: Object.keys(customerData).length
            });

        } catch (err) {
            console.error("Error calculating product performance:", err);
        } finally {
            setProductModalLoading(false);
        }
    };

    const closeProductModal = () => {
        setShowProductModal(false);
        setSelectedProduct(null);
        setProductPerformance(null);
        setCustomerPurchases([]);
    };

    // ============ EXPORT FUNCTIONS ============
    const exportToPDF = () => {
        try {
            if (!filteredProducts || filteredProducts.length === 0) {
                showErrorToast("No data available to export!");
                return;
            }

            const doc = new jsPDF();
            doc.text("Product Report", 14, 15);
            doc.setFontSize(10);
            doc.text(
                `Generated: ${new Date().toLocaleDateString("en-IN")}`,
                14,
                22
            );

            autoTable(doc, {
                startY: 30,
                head: [
                    ["S.No", "Product Name", "Code", "Category", "Price", "Stock", "Status"]
                ],
                body: filteredProducts.map((p, idx) => [
                    idx + 1,
                    p.product_name || "-",
                    p.product_code || "-",
                    p.category_name || "-",
                    `₹${p.selling_price || 0}`,
                    p.stock_quantity ?? 0,
                    p.is_active === 1 ? "Active" : "Inactive",
                ]),
            });

            doc.save("product_report.pdf");

            // ✅ SUCCESS TOAST
            showSuccessToast("PDF exported successfully!");
        } catch (error) {
            console.error("PDF export error:", error);

            // ❌ ERROR TOAST
            showErrorToast("Failed to export PDF!");
        }
    };


    const exportToExcel = () => {
        try {
            if (!filteredProducts || filteredProducts.length === 0) {
                showErrorToast("No data available to export!");
                return;
            }

            const worksheet = XLSX.utils.json_to_sheet(
                filteredProducts.map((p, idx) => ({
                    "S.No": idx + 1,
                    "Product Name": p.product_name || "-",
                    "Product Code": p.product_code || "-",
                    Category: p.category_name || "-",
                    Brand: p.brand_name || "-",
                    "Original Price": p.original_price ?? 0,
                    "Selling Price": p.selling_price ?? 0,
                    "Stock Quantity": p.stock_quantity ?? 0,
                    Status: p.is_active === 1 ? "Active" : "Inactive",
                }))
            );

            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Products");

            XLSX.writeFile(workbook, "product_report.xlsx");

            // ✅ SUCCESS TOAST
            showSuccessToast("Excel exported successfully!");
        } catch (error) {
            console.error("Excel export error:", error);

            // ❌ ERROR TOAST
            showErrorToast("Failed to export Excel!");
        }
    };


    // ============ TABLE STYLES ============
    const customStyles = {
        table: {
            style: {
                border: "1px solid #e5e7eb",
                borderRadius: "10px",
                backgroundColor: "#fff",
            },
        },
        headCells: {
            style: {
                backgroundColor: "#f1f5f9",
                color: "#0f172a",
                fontWeight: "700",
                fontSize: "14px",
                borderBottom: "1px solid #e2e8f0",
                paddingTop: "10px",
                paddingBottom: "10px",
                lineHeight: "1.2",
            },
        },
        rows: {
            style: {
                borderBottom: "1px solid #f1f5f1",
                fontSize: "14px",
                minHeight: "56px",
            },
        },
        cells: { style: { paddingTop: "14px", paddingBottom: "14px" } },
        pagination: {
            style: {
                borderTop: "1px solid #e2e8f0",
                backgroundColor: "#fff",
                padding: "12px",
            },
        },
    };

    // ============ TABLE COLUMNS ============
    const columns = [
        {
            name: "S.No",
            selector: (row, index) => index + 1,
            width: "70px",
        },
        {
            name: "Product",
            cell: (row) => (
                <div className="d-flex align-items-center gap-2">
                    <img
                        src={getProductImage(row)}
                        alt="product"
                        className="rounded"
                        style={{ width: "36px", height: "36px", objectFit: "contain" }}
                        onError={(e) => {
                            if (!e.currentTarget.src.includes("placeholder-product.png")) {
                                e.currentTarget.src = "assets/img/placeholder-product.png";
                            }
                        }}
                    />
                    <div>
                        <span className="fw-semibold d-block" style={{ fontSize: "13px" }}>{row.product_name}</span>
                        <span className="text-muted" style={{ fontSize: "11px" }}>{row.product_code}</span>
                    </div>
                </div>
            ),
            minWidth: "220px",
        },
        {
            name: "Category",
            cell: (row) => (
                <span className="badge bg-soft-info text-info" style={{ fontWeight: 600 }}>
                    {row.category_name || "—"}
                </span>
            ),
            width: "130px",
        },
        {
            name: "Brand",
            selector: (row) => row.brand_name || "—",
            width: "120px",
        },
        {
            name: "Price",
            cell: (row) => (
                <span className="fw-bold" style={{ color: "#059669" }}>₹{row.selling_price || 0}</span>
            ),
            width: "100px",
        },
        {
            name: "Stock",
            cell: (row) => {
                const stock = row.stock_quantity || 0;
                let badgeClass = "bg-soft-success text-success";
                if (stock === 0) badgeClass = "bg-soft-danger text-danger";
                else if (stock < 10) badgeClass = "bg-soft-warning text-warning";
                return (
                    <span className={`badge ${badgeClass}`} style={{ fontWeight: 600 }}>
                        {stock}
                    </span>
                );
            },
            width: "90px",
        },
        {
            name: "Status",
            cell: (row) => (
                <span className={`badge py-1 fw-bold ${row.is_active === 1 ? "bg-success-subtle text-success" : "bg-danger-subtle text-danger"}`}>
                    {row.is_active === 1 ? "Active" : "Inactive"}
                </span>
            ),
            width: "100px",
        },
        {
            name: "Action",
            cell: (row) => (
                <button
                    className="btn btn-sm btn-light d-flex align-items-center"
                    onClick={() => openProductModal(row)}
                    title="View Details"
                >
                    <i className="isax isax-eye"></i>
                </button>
            ),
            width: "80px",
        },
    ];

    // Pie chart active shape renderer
    const renderActiveShape = (props) => {
        const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill, payload } = props;
        return (
            <g>
                <text x={cx} y={cy - 6} textAnchor="middle" fontSize={14} fontWeight={700} fill="#111">
                    {payload.name}
                </text>
                <text x={cx} y={cy + 14} textAnchor="middle" fontSize={12} fontWeight={500} fill="#6b7280">
                    {payload.value}
                </text>
                <Sector
                    cx={cx}
                    cy={cy}
                    innerRadius={innerRadius}
                    outerRadius={outerRadius + 10}
                    startAngle={startAngle}
                    endAngle={endAngle}
                    fill={fill}
                />
            </g>
        );
    };

    const tabs = [
        { id: "overview", label: "Overview", icon: "isax-chart-21" },
        { id: "inventory", label: "Inventory", icon: "isax-box-1" },
        { id: "performance", label: "Performance", icon: "isax-trend-up" },
        { id: "category", label: "Category Analysis", icon: "isax-category-2" },
    ];

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                {/* Page Header */}
                <div className="card mb-4" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                    <div className="card-body p-4">
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-3">
                            <div>
                                <h4 className="fw-bold mb-1 d-flex align-items-center gap-2">
                                    <i className="isax isax-chart-square" style={{ color: "#667eea" }}></i>
                                    Product Reports
                                </h4>
                                <p className="text-muted mb-0">Comprehensive product analytics and performance insights</p>
                            </div>
                            <div className="d-flex gap-2">
                                <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center gap-2">
                                    <i className="isax isax-document"></i> Export PDF
                                </button>
                                <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center gap-2">
                                    <i className="isax isax-document-text"></i> Export Excel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Premium Tab Navigation */}
                <div
                    className="d-flex align-items-center gap-2 mb-4 position-relative p-2"
                    style={{
                        background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
                        borderRadius: "14px",
                        border: "1px solid #e5e7eb",
                    }}
                >
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`btn d-flex align-items-center gap-2 position-relative`}
                            style={{
                                borderRadius: "10px",
                                padding: "10px 20px",
                                fontWeight: 600,
                                fontSize: "14px",
                                border: "none",
                                background: activeTab === tab.id
                                    ? "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
                                    : "transparent",
                                color: activeTab === tab.id ? "#fff" : "#6b7280",
                                transition: "all 0.3s ease",
                            }}
                        >
                            <i className={`isax ${tab.icon}`} style={{ fontSize: "15px" }}></i>
                            {tab.label}
                        </button>
                    ))}
                </div>
                {/* TAB CONTENT */}
                <div className="tab-content">
                    {/* OVERVIEW TAB */}
                    {activeTab === "overview" && (
                        <div className="fade show active">
                            {/* Metric Cards */}
                            <div className="row g-3 mb-4">
                                {[
                                    {
                                        icon: "isax-box-1",
                                        gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                        lightBg: "rgba(102, 126, 234, 0.08)",
                                        color: "#667eea",
                                        label: "Total Products",
                                        value: loading ? "..." : reportStats.totalProducts,
                                        subLabel: `${reportStats.activeProducts} active`,
                                    },
                                    {
                                        icon: "isax-tick-circle",
                                        gradient: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
                                        lightBg: "rgba(17, 153, 142, 0.08)",
                                        color: "#11998e",
                                        label: "In Stock",
                                        value: loading ? "..." : reportStats.inStock,
                                        subLabel: "Sufficient quantity",
                                    },
                                    {
                                        icon: "isax-warning-2",
                                        gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
                                        lightBg: "rgba(240, 147, 251, 0.08)",
                                        color: "#f093fb",
                                        label: "Low Stock",
                                        value: loading ? "..." : reportStats.lowStock,
                                        subLabel: "Below 10 units",
                                    },
                                    {
                                        icon: "isax-close-circle",
                                        gradient: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)",
                                        lightBg: "rgba(235, 51, 73, 0.08)",
                                        color: "#eb3349",
                                        label: "Out of Stock",
                                        value: loading ? "..." : reportStats.outOfStock,
                                        subLabel: "Need restock",
                                    },
                                    {
                                        icon: "isax-money-recive",
                                        gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
                                        lightBg: "rgba(67, 233, 123, 0.08)",
                                        color: "#43e97b",
                                        label: "Stock Value",
                                        value: loading ? "..." : `₹${(reportStats.totalStockValue || 0).toLocaleString('en-IN')}`,
                                        subLabel: "Total inventory value",
                                    },
                                    {
                                        icon: "isax-category-2",
                                        gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
                                        lightBg: "rgba(79, 172, 254, 0.08)",
                                        color: "#4facfe",
                                        label: "Categories",
                                        value: loading ? "..." : categories.length,
                                        subLabel: "Product categories",
                                    },
                                    {
                                        icon: "isax-crown-1",
                                        gradient: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
                                        lightBg: "rgba(250, 112, 154, 0.08)",
                                        color: "#fa709a",
                                        label: "Best Seller",
                                        value: loading ? "..." : reportStats.bestSeller?.product_name?.substring(0, 12) + "..." || "—",
                                        subLabel: reportStats.bestSeller ? `Stock: ${reportStats.bestSeller.stock_quantity}` : "—",
                                    },
                                    {
                                        icon: "isax-shopping-bag",
                                        gradient: "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
                                        lightBg: "rgba(161, 140, 209, 0.08)",
                                        color: "#a18cd1",
                                        label: "Active Products",
                                        value: loading ? "..." : reportStats.activeProducts,
                                        subLabel: "Currently listed",
                                    },
                                ].map((item, index) => (
                                    <div key={index} className="col-6 col-lg-3">
                                        <div
                                            className="card h-100 position-relative overflow-hidden"
                                            style={{
                                                background: "#fff",
                                                border: "1px solid #e5e7eb",
                                                borderRadius: "16px",
                                                transition: "all 0.3s ease",
                                                cursor: "pointer",
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.transform = "translateY(-4px)";
                                                e.currentTarget.style.borderColor = "#d1d5db";
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.transform = "translateY(0)";
                                                e.currentTarget.style.borderColor = "#e5e7eb";
                                            }}
                                        >
                                            <div
                                                style={{
                                                    position: "absolute",
                                                    top: 0,
                                                    right: 0,
                                                    width: "100px",
                                                    height: "100px",
                                                    background: item.lightBg,
                                                    borderRadius: "0 16px 0 100%",
                                                    opacity: 0.6,
                                                }}
                                            />
                                            <div className="card-body p-3 position-relative">
                                                <div className="d-flex align-items-start justify-content-between">
                                                    <div className="flex-grow-1">
                                                        <p className="mb-1 text-uppercase fw-semibold" style={{ fontSize: "11px", letterSpacing: "0.5px", color: "#6b7280" }}>
                                                            {item.label}
                                                        </p>
                                                        <h3 className="mb-1 fw-bold" style={{ fontSize: "24px", color: "#1a1a2e", lineHeight: 1.2 }}>
                                                            {item.value}
                                                        </h3>
                                                        <span className="d-inline-flex align-items-center gap-1" style={{ fontSize: "12px", color: "#9ca3af" }}>
                                                            {item.subLabel}
                                                        </span>
                                                    </div>
                                                    <div
                                                        className="d-flex align-items-center justify-content-center flex-shrink-0"
                                                        style={{
                                                            width: "48px",
                                                            height: "48px",
                                                            borderRadius: "14px",
                                                            background: item.gradient,
                                                            boxShadow: `0 8px 20px ${item.color}30`,
                                                        }}
                                                    >
                                                        <i className={`isax ${item.icon}`} style={{ fontSize: "22px", color: "#fff" }} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Charts Row */}
                            <div className="row g-3 mb-4">
                                {/* Pie Chart */}
                                <div className="col-md-4">
                                    <div className="card h-100" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                                        <div className="card-body p-4">
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <h6 className="card-title fw-bold mb-0">Products Distribution</h6>
                                                <div className="dropdown">
                                                    <button
                                                        className="btn btn-sm d-flex align-items-center gap-2"
                                                        onClick={() => setPieDropdownOpen(!pieDropdownOpen)}
                                                        style={{
                                                            border: "1px solid #e5e7eb",
                                                            borderRadius: 8,
                                                            padding: "6px 14px",
                                                            background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
                                                            fontSize: 13,
                                                            color: "#374151",
                                                            fontWeight: 500,
                                                        }}
                                                    >
                                                        <i className="isax isax-chart-2" style={{ fontSize: 14, color: "#667eea" }}></i>
                                                        <span>{pieChartFilter === "category" ? "By Category" : "By Stock"}</span>
                                                        <i className={`isax isax-arrow-${pieDropdownOpen ? 'up' : 'down'}-1`} style={{ fontSize: 12, color: "#9ca3af" }}></i>
                                                    </button>
                                                    {pieDropdownOpen && (
                                                        <ul
                                                            className="dropdown-menu show shadow-lg border-0"
                                                            style={{ minWidth: 130, borderRadius: 10, padding: "8px 0", position: "absolute", right: 0, top: "100%", marginTop: 4 }}
                                                        >
                                                            {[{ id: "category", label: "By Category" }, { id: "stock", label: "By Stock Status" }].map((option) => (
                                                                <li key={option.id}>
                                                                    <button
                                                                        className={`dropdown-item d-flex align-items-center gap-2`}
                                                                        style={{
                                                                            fontSize: 13,
                                                                            padding: "8px 16px",
                                                                            color: pieChartFilter === option.id ? "#667eea" : "#374151",
                                                                            fontWeight: pieChartFilter === option.id ? 600 : 400,
                                                                            background: pieChartFilter === option.id ? "#f0f1ff" : "transparent",
                                                                        }}
                                                                        onClick={() => {
                                                                            setPieChartFilter(option.id);
                                                                            setPieDropdownOpen(false);
                                                                        }}
                                                                    >
                                                                        {pieChartFilter === option.id && <i className="isax isax-tick-circle" style={{ fontSize: 14, color: "#667eea" }}></i>}
                                                                        {option.label}
                                                                    </button>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    )}
                                                </div>
                                            </div>
                                            <div style={{ height: 280 }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie
                                                            data={pieData}
                                                            cx="50%"
                                                            cy="50%"
                                                            innerRadius={60}
                                                            outerRadius={100}
                                                            dataKey="value"
                                                            labelLine={false}
                                                        >
                                                            {pieData.map((entry, index) => (
                                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                                            ))}
                                                        </Pie>
                                                        <Tooltip
                                                            contentStyle={{
                                                                background: "#fff",
                                                                border: "none",
                                                                borderRadius: "10px",
                                                                boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
                                                                padding: "10px 14px",
                                                            }}
                                                        />
                                                        <Legend verticalAlign="bottom" height={36} />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Bar Chart - Top Products */}
                                <div className="col-md-8">
                                    <div className="card h-100" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                                        <div className="card-body p-4">
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <h6 className="card-title fw-bold mb-0">Top Products by Stock Value</h6>
                                            </div>
                                            <div style={{ height: 280 }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={topSellingProducts} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                                        <XAxis type="number" tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                                                        <YAxis type="category" dataKey="name" width={120} style={{ fontSize: 12 }} />
                                                        <Tooltip
                                                            formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, "Stock Value"]}
                                                            contentStyle={{
                                                                background: "#fff",
                                                                border: "none",
                                                                borderRadius: "10px",
                                                                boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
                                                            }}
                                                        />
                                                        <Bar dataKey="value" fill="url(#colorGradient)" radius={[0, 8, 8, 0]} />
                                                        <defs>
                                                            <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
                                                                <stop offset="0%" stopColor="#667eea" />
                                                                <stop offset="100%" stopColor="#764ba2" />
                                                            </linearGradient>
                                                        </defs>
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* INVENTORY TAB */}
                    {activeTab === "inventory" && (
                        <div className="fade show active">
                            {/* Filters */}
                            <div className="card mb-4" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                                <div className="card-body p-4">
                                    <div className="row g-3 align-items-end">
                                        <div className="col-md-3">
                                            <label className="form-label fw-semibold" style={{ fontSize: "13px" }}>Search</label>
                                            <div className="position-relative">
                                                <input
                                                    type="text"
                                                    className="form-control ps-5"
                                                    placeholder="Search products..."
                                                    value={searchText}
                                                    onChange={(e) => setSearchText(e.target.value)}
                                                    style={{ borderRadius: "10px" }}
                                                />
                                                <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                                            </div>
                                        </div>
                                        <div className="col-md-3">
                                            <label className="form-label fw-semibold" style={{ fontSize: "13px" }}>Category</label>
                                            <select
                                                className="form-select"
                                                value={categoryFilter}
                                                onChange={(e) => setCategoryFilter(e.target.value)}
                                                style={{ borderRadius: "10px" }}
                                            >
                                                <option value="">All Categories</option>
                                                {categories.map((cat) => (
                                                    <option key={cat.id} value={cat.category_name}>{cat.category_name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="col-md-4">
                                            <label className="form-label fw-semibold" style={{ fontSize: "13px" }}>Stock Status</label>
                                            <div className="d-flex gap-2 flex-wrap">
                                                {[
                                                    { id: "all", label: "All", color: "#6b7280" },
                                                    { id: "inStock", label: "In Stock", color: "#22C55E" },
                                                    { id: "lowStock", label: "Low Stock", color: "#F59E0B" },
                                                    { id: "outOfStock", label: "Out of Stock", color: "#EF4444" },
                                                ].map((option) => (
                                                    <button
                                                        key={option.id}
                                                        className="btn btn-sm"
                                                        onClick={() => setStockFilter(option.id)}
                                                        style={{
                                                            borderRadius: "20px",
                                                            padding: "6px 14px",
                                                            fontSize: "12px",
                                                            fontWeight: 600,
                                                            background: stockFilter === option.id ? option.color : "#f3f4f6",
                                                            color: stockFilter === option.id ? "#fff" : "#374151",
                                                            border: "none",
                                                            transition: "all 0.2s ease",
                                                        }}
                                                    >
                                                        {option.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="col-md-2 text-end">
                                            <button
                                                className="btn btn-outline-secondary"
                                                onClick={() => {
                                                    setSearchText("");
                                                    setCategoryFilter("");
                                                    setStockFilter("all");
                                                }}
                                                style={{ borderRadius: "10px" }}
                                            >
                                                Reset Filters
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Products Table */}
                            <div className="card" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                                <div className="card-body p-0">
                                    <DataTable
                                        columns={columns}
                                        data={filteredProducts}
                                        progressPending={loading}
                                        progressComponent={
                                            <div className="text-center py-4">
                                                <div className="spinner-border text-primary" role="status">
                                                    <span className="visually-hidden">Loading...</span>
                                                </div>
                                                <p className="mt-2 text-muted">Fetching Products Data...</p>
                                            </div>
                                        }
                                        pagination
                                        paginationPerPage={10}
                                        highlightOnHover
                                        responsive
                                        noDataComponent={<div className="text-center py-4"><p className="text-muted">No products found</p></div>}
                                        customStyles={customStyles}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* PERFORMANCE TAB */}
                    {activeTab === "performance" && (
                        <div className="fade show active">
                            {/* Out of Stock Products */}
                            <div className="card mb-4" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                                <div className="card-header bg-danger-subtle border-0 p-4">
                                    <h6 className="fw-bold mb-0 text-danger d-flex align-items-center gap-2">
                                        <i className="isax isax-warning-2"></i>
                                        Out of Stock Products ({reportStats.outOfStock})
                                    </h6>
                                </div>
                                <div className="card-body p-0">
                                    <DataTable
                                        columns={columns.filter(c => c.name !== "Action")}
                                        data={products.filter(p => p.stock_quantity === 0 || p.stock_quantity === null)}
                                        pagination
                                        paginationPerPage={5}
                                        highlightOnHover
                                        responsive
                                        noDataComponent={<div className="text-center py-4 text-success"><i className="isax isax-tick-circle me-2"></i>No out of stock products!</div>}
                                        customStyles={customStyles}
                                    />
                                </div>
                            </div>

                            {/* Low Stock Products */}
                            <div className="card" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                                <div className="card-header bg-warning-subtle border-0 p-4">
                                    <h6 className="fw-bold mb-0 text-warning d-flex align-items-center gap-2">
                                        <i className="isax isax-info-circle"></i>
                                        Low Stock Products ({reportStats.lowStock})
                                    </h6>
                                </div>
                                <div className="card-body p-0">
                                    <DataTable
                                        columns={columns.filter(c => c.name !== "Action")}
                                        data={products.filter(p => p.stock_quantity > 0 && p.stock_quantity < 10)}
                                        pagination
                                        paginationPerPage={5}
                                        highlightOnHover
                                        responsive
                                        noDataComponent={<div className="text-center py-4 text-success"><i className="isax isax-tick-circle me-2"></i>All products have sufficient stock!</div>}
                                        customStyles={customStyles}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CATEGORY ANALYSIS TAB */}
                    {activeTab === "category" && (
                        <div className="fade show active">
                            {/* Category Stats Cards */}
                            <div className="row g-3 mb-4">
                                {reportStats.byCategory.slice(0, 8).map((cat, index) => (
                                    <div key={index} className="col-6 col-lg-3">
                                        <div
                                            className="card h-100 position-relative overflow-hidden"
                                            style={{
                                                background: "#fff",
                                                border: "1px solid #e5e7eb",
                                                borderRadius: "16px",
                                                transition: "all 0.3s ease",
                                                cursor: "pointer",
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.transform = "translateY(-4px)";
                                                e.currentTarget.style.borderColor = "#d1d5db";
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.transform = "translateY(0)";
                                                e.currentTarget.style.borderColor = "#e5e7eb";
                                            }}
                                        >
                                            <div
                                                style={{
                                                    position: "absolute",
                                                    top: 0,
                                                    right: 0,
                                                    width: "100px",
                                                    height: "100px",
                                                    background: `${COLORS[index % COLORS.length]}15`,
                                                    borderRadius: "0 16px 0 100%",
                                                    opacity: 0.6,
                                                }}
                                            />
                                            <div className="card-body p-3 position-relative">
                                                <div className="d-flex align-items-start justify-content-between">
                                                    <div className="flex-grow-1">
                                                        <p className="mb-1 text-uppercase fw-semibold" style={{ fontSize: "11px", letterSpacing: "0.5px", color: "#6b7280" }}>
                                                            {cat.name}
                                                        </p>
                                                        <h3 className="mb-1 fw-bold" style={{ fontSize: "24px", color: "#1a1a2e", lineHeight: 1.2 }}>
                                                            {cat.count}
                                                        </h3>
                                                        <span className="d-inline-flex align-items-center gap-1" style={{ fontSize: "12px", color: "#9ca3af" }}>
                                                            ₹{(cat.value || 0).toLocaleString('en-IN')} value
                                                        </span>
                                                    </div>
                                                    <div
                                                        className="d-flex align-items-center justify-content-center flex-shrink-0"
                                                        style={{
                                                            width: "48px",
                                                            height: "48px",
                                                            borderRadius: "14px",
                                                            background: COLORS[index % COLORS.length],
                                                        }}
                                                    >
                                                        <i className="isax isax-category-2" style={{ fontSize: "22px", color: "#fff" }} />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Category Charts Row */}
                            <div className="row g-3 mb-4">
                                {/* Category Distribution Bar Chart */}
                                <div className="col-md-8">
                                    <div className="card h-100" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                                        <div className="card-body p-4">
                                            <div className="d-flex justify-content-between align-items-center mb-3">
                                                <h6 className="card-title fw-bold mb-0">Products by Category</h6>
                                                <span className="badge bg-primary-light text-primary">{categories.length} Categories</span>
                                            </div>
                                            <div style={{ height: 300 }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <BarChart data={reportStats.byCategory} layout="vertical" margin={{ top: 5, right: 30, left: 80, bottom: 5 }}>
                                                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                                        <XAxis type="number" />
                                                        <YAxis type="category" dataKey="name" width={80} style={{ fontSize: 12 }} />
                                                        <Tooltip
                                                            formatter={(value, name) => [value, name === "count" ? "Products" : "Stock Value"]}
                                                            contentStyle={{
                                                                background: "#fff",
                                                                border: "none",
                                                                borderRadius: "10px",
                                                                boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
                                                            }}
                                                        />
                                                        <Bar dataKey="count" fill="url(#categoryGradient)" radius={[0, 8, 8, 0]} />
                                                        <defs>
                                                            <linearGradient id="categoryGradient" x1="0" y1="0" x2="1" y2="0">
                                                                <stop offset="0%" stopColor="#667eea" />
                                                                <stop offset="100%" stopColor="#764ba2" />
                                                            </linearGradient>
                                                        </defs>
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Stock Value by Category Pie */}
                                <div className="col-md-4">
                                    <div className="card h-100" style={{ borderRadius: "16px", border: "1px solid #e5e7eb" }}>
                                        <div className="card-body p-4">
                                            <h6 className="card-title fw-bold mb-3">Stock Value Distribution</h6>
                                            <div style={{ height: 300 }}>
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <PieChart>
                                                        <Pie
                                                            data={reportStats.byCategory.map((cat, idx) => ({
                                                                name: cat.name,
                                                                value: cat.value || 0,
                                                                color: PIE_COLORS[idx % PIE_COLORS.length]
                                                            }))}
                                                            cx="50%"
                                                            cy="50%"
                                                            innerRadius={50}
                                                            outerRadius={90}
                                                            dataKey="value"
                                                            labelLine={false}
                                                        >
                                                            {reportStats.byCategory.map((entry, index) => (
                                                                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                                            ))}
                                                        </Pie>
                                                        <Tooltip
                                                            formatter={(value) => [`₹${value.toLocaleString('en-IN')}`, "Stock Value"]}
                                                            contentStyle={{
                                                                background: "#fff",
                                                                border: "none",
                                                                borderRadius: "10px",
                                                                boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
                                                            }}
                                                        />
                                                        <Legend verticalAlign="bottom" height={36} />
                                                    </PieChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Category Details Table */}
                            <div className="card border-0" style={{ borderRadius: "16px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }}>
                                <div className="card-header bg-white d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                                    <h6 className="fw-bold mb-0 text-primary d-flex align-items-center gap-2">
                                        <i className="isax isax-category-2"></i>
                                        Category Breakdown
                                    </h6>
                                    <span className="badge bg-primary">{categories.length} Categories</span>
                                </div>
                                <div className="card-body p-0">
                                    <DataTable
                                        columns={[
                                            { name: "S.No", selector: (row, index) => index + 1, width: "70px" },
                                            {
                                                name: "Category",
                                                cell: (row) => (
                                                    <div className="d-flex align-items-center gap-2">
                                                        <div className="d-flex align-items-center justify-content-center" style={{ width: "36px", height: "36px", borderRadius: "10px", background: "#f0f5ff" }}>
                                                            <i className="isax isax-category-2" style={{ color: "#667eea" }}></i>
                                                        </div>
                                                        <span className="fw-semibold">{row.name}</span>
                                                    </div>
                                                ),
                                                minWidth: "200px",
                                            },
                                            {
                                                name: "Products",
                                                cell: (row) => <span className="badge bg-primary">{row.count}</span>,
                                                center: true,
                                                width: "120px",
                                            },
                                            {
                                                name: "Stock Value",
                                                cell: (row) => <span className="fw-bold text-success">₹{(row.value || 0).toLocaleString('en-IN')}</span>,
                                                width: "150px",
                                            },
                                            {
                                                name: "% of Total",
                                                cell: (row) => {
                                                    const pct = reportStats.totalProducts > 0 ? ((row.count / reportStats.totalProducts) * 100).toFixed(1) : 0;
                                                    return (
                                                        <div className="d-flex align-items-center gap-2" style={{ width: "100%" }}>
                                                            <div className="progress flex-grow-1" style={{ height: "8px", borderRadius: "4px" }}>
                                                                <div className="progress-bar" style={{ width: `${pct}%`, background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" }}></div>
                                                            </div>
                                                            <span className="fw-semibold" style={{ fontSize: "12px", minWidth: "40px" }}>{pct}%</span>
                                                        </div>
                                                    );
                                                },
                                                minWidth: "180px",
                                            },
                                        ]}
                                        data={reportStats.byCategory}
                                        pagination
                                        paginationPerPage={10}
                                        highlightOnHover
                                        responsive
                                        noDataComponent={<div className="text-center py-4 text-muted"><i className="isax isax-category-2 fs-1 d-block mb-2 opacity-50"></i>No categories found</div>}
                                        customStyles={customStyles}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* ============ PRODUCT PERFORMANCE XL MODAL (PREMIUM REDESIGNED) ============ */}
                {showProductModal && selectedProduct && (
                    <div className="modal fade show d-block" style={{ background: "rgba(0,0,0,0.5)", backdropFilter: "blur(4px)" }} onClick={closeProductModal}>
                        <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
                            <div className="modal-content" style={{ borderRadius: "20px", border: "none", boxShadow: "rgba(0, 0, 0, 0.15) 0px 25px 50px -12px" }}>
                                {/* Clean Simple Header */}
                                <div className="modal-header border-bottom" style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "20px 24px" }}>
                                    <div className="d-flex align-items-center gap-3">
                                        <div className="d-flex align-items-center justify-content-center" style={{ width: "50px", height: "50px", borderRadius: "14px", background: "#f0f5ff" }}>
                                            <i className="isax isax-box-1" style={{ fontSize: "24px", color: "#667eea" }}></i>
                                        </div>
                                        <div>
                                            <h5 className="mb-0 fw-bold" style={{ fontSize: "18px" }}>{selectedProduct?.product_name || "Product"}</h5>
                                            <small className="text-muted">Performance Dashboard</small>
                                        </div>
                                    </div>
                                    <button type="button" className="btn-close" onClick={closeProductModal}></button>
                                </div>

                                <div className="modal-body" style={{ maxHeight: "75vh", overflowY: "auto", padding: "24px", background: "#f8fafc" }}>
                                    {productModalLoading ? (
                                        <div className="text-center py-5">
                                            <div className="spinner-border text-primary" role="status" style={{ width: "3rem", height: "3rem" }}></div>
                                            <p className="mt-3 text-muted">Loading performance data...</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Premium Stats Cards Row */}
                                            <div className="row g-3 mb-4">
                                                {/* Total Orders Card */}
                                                <div className="col-6 col-lg-3">
                                                    <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                                                        <div className="card-body d-flex align-items-center gap-3 p-3">
                                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#dcfce7" }}>
                                                                <i className="isax isax-shopping-cart" style={{ fontSize: "22px", color: "#22C55E" }}></i>
                                                            </div>
                                                            <div>
                                                                <h3 className="mb-0 fw-bold" style={{ color: "#22C55E", fontSize: "22px" }}>{productPerformance?.totalOrders || 0}</h3>
                                                                <span className="text-muted" style={{ fontSize: "13px" }}>Total Orders</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                {/* Quantity Sold Card */}
                                                <div className="col-6 col-lg-3">
                                                    <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                                                        <div className="card-body d-flex align-items-center gap-3 p-3">
                                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#e0e7ff" }}>
                                                                <i className="isax isax-box-1" style={{ fontSize: "22px", color: "#6366F1" }}></i>
                                                            </div>
                                                            <div>
                                                                <h3 className="mb-0 fw-bold" style={{ color: "#6366F1", fontSize: "22px" }}>{productPerformance?.totalQtySold || 0}</h3>
                                                                <span className="text-muted" style={{ fontSize: "13px" }}>Qty Sold</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                {/* Revenue Card */}
                                                <div className="col-6 col-lg-3">
                                                    <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                                                        <div className="card-body d-flex align-items-center gap-3 p-3">
                                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#fef3c7" }}>
                                                                <i className="isax isax-money-recive" style={{ fontSize: "22px", color: "#F59E0B" }}></i>
                                                            </div>
                                                            <div>
                                                                <h3 className="mb-0 fw-bold" style={{ color: "#F59E0B", fontSize: "22px" }}>₹{(productPerformance?.totalRevenue || 0).toLocaleString('en-IN')}</h3>
                                                                <span className="text-muted" style={{ fontSize: "13px" }}>Revenue</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                                {/* Customers Card */}
                                                <div className="col-6 col-lg-3">
                                                    <div className="card h-100" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                                                        <div className="card-body d-flex align-items-center gap-3 p-3">
                                                            <div className="d-flex align-items-center justify-content-center" style={{ width: "48px", height: "48px", borderRadius: "12px", background: "#fee2e2" }}>
                                                                <i className="isax isax-profile-2user" style={{ fontSize: "22px", color: "#EF4444" }}></i>
                                                            </div>
                                                            <div>
                                                                <h3 className="mb-0 fw-bold" style={{ color: "#EF4444", fontSize: "22px" }}>{productPerformance?.uniqueCustomers || 0}</h3>
                                                                <span className="text-muted" style={{ fontSize: "13px" }}>Customers</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Product Details Section */}
                                            <div className="card mb-4" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                                                <div className="card-header bg-white d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                                                    <h6 className="mb-0 fw-bold">
                                                        <i className="isax isax-info-circle me-2 text-primary"></i>
                                                        Product Information
                                                    </h6>
                                                    <span className={`badge ${selectedProduct.is_active === 1 ? 'bg-success' : 'bg-danger'}`}>
                                                        {selectedProduct.is_active === 1 ? "Active" : "Inactive"}
                                                    </span>
                                                </div>
                                                <div className="card-body">
                                                    <div className="row align-items-center">
                                                        <div className="col-md-3 text-center">
                                                            <img src={getProductImage(selectedProduct)} alt={selectedProduct.product_name} className="img-fluid rounded-3 mb-2" style={{ maxHeight: "120px", objectFit: "contain" }} onError={(e) => { e.currentTarget.src = "assets/img/placeholder-product.png"; }} />
                                                            <span className="badge bg-primary">{selectedProduct.product_code}</span>
                                                        </div>
                                                        <div className="col-md-9">
                                                            <div className="row g-3">
                                                                {[
                                                                    { label: "Category", value: selectedProduct.category_name || "—", icon: "isax-category-2", color: "#4facfe" },
                                                                    { label: "Brand", value: selectedProduct.brand_name || "—", icon: "isax-tag", color: "#11998e" },
                                                                    { label: "Original Price", value: `₹${selectedProduct.original_price || 0}`, icon: "isax-money", color: "#6b7280" },
                                                                    { label: "Selling Price", value: `₹${selectedProduct.selling_price || 0}`, icon: "isax-money-recive", color: "#059669" },
                                                                    { label: "Discount", value: `${selectedProduct.discount_percentage || 0}%`, icon: "isax-discount-shape", color: "#f59e0b" },
                                                                    { label: "Stock", value: selectedProduct.stock_quantity || 0, icon: "isax-box-1", color: selectedProduct.stock_quantity < 10 ? "#ef4444" : "#22c55e" },
                                                                ].map((item, i) => (
                                                                    <div key={i} className="col-4">
                                                                        <div style={{ background: "#f8f9ff", borderLeft: `4px solid ${item.color}`, padding: "8px", borderRadius: "8px" }}>
                                                                            <small className="text-muted small fw-semibold">{item.label}</small>
                                                                            <div className="d-flex align-items-center mt-1">
                                                                                <i className={`isax ${item.icon}`} style={{ color: item.color, marginRight: "6px", fontSize: "16px" }}></i>
                                                                                <span className="fw-semibold" style={{ fontSize: "13px" }}>{item.value}</span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Customer Purchases Table */}
                                            <div className="card" style={{ borderRadius: "16px", border: "none", boxShadow: "rgba(0, 0, 0, 0.04) 0px 4px 12px" }}>
                                                <div className="card-header bg-white d-flex align-items-center justify-content-between" style={{ borderBottom: "1px solid #e5e7eb", borderRadius: "16px 16px 0 0" }}>
                                                    <h6 className="mb-0 fw-bold">
                                                        <i className="isax isax-profile-2user me-2 text-success"></i>
                                                        Customer Purchases
                                                    </h6>
                                                    <span className="badge bg-success-light text-success">
                                                        {customerPurchases.length} Customers
                                                    </span>
                                                </div>
                                                <div className="card-body p-0">
                                                    <div className="table-responsive" style={{ maxHeight: "300px" }}>
                                                        <table className="table table-hover mb-0" style={{ fontSize: "14px" }}>
                                                            <thead className="table-light sticky-top">
                                                                <tr>
                                                                    <th style={{ fontWeight: 600, padding: "12px 16px" }}>Customer</th>
                                                                    <th style={{ fontWeight: 600 }}>Phone</th>
                                                                    <th style={{ fontWeight: 600, textAlign: "center" }}>Qty Purchased</th>
                                                                    <th style={{ fontWeight: 600 }}>Total Amount</th>
                                                                    <th style={{ fontWeight: 600, textAlign: "center" }}>Orders</th>
                                                                    <th style={{ fontWeight: 600 }}>Last Order</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {customerPurchases.length === 0 ? (
                                                                    <tr>
                                                                        <td colSpan="6" className="text-center py-4 text-muted">
                                                                            <i className="isax isax-profile-2user fs-1 d-block mb-2 opacity-50"></i>
                                                                            No customer purchases found for this product
                                                                        </td>
                                                                    </tr>
                                                                ) : (
                                                                    customerPurchases.map((customer, idx) => (
                                                                        <tr key={idx}>
                                                                            <td style={{ padding: "10px 16px" }}>
                                                                                <div className="d-flex align-items-center gap-2">
                                                                                    <div className="d-flex align-items-center justify-content-center" style={{ width: "32px", height: "32px", borderRadius: "8px", background: "#dcfce7" }}>
                                                                                        <i className="isax isax-user text-success" style={{ fontSize: "14px" }}></i>
                                                                                    </div>
                                                                                    <span className="fw-medium">{customer.customer_name}</span>
                                                                                </div>
                                                                            </td>
                                                                            <td>{customer.phone}</td>
                                                                            <td className="text-center"><span className="badge bg-primary">{customer.total_quantity}</span></td>
                                                                            <td className="fw-bold text-success">₹{customer.total_amount.toLocaleString('en-IN')}</td>
                                                                            <td className="text-center"><span className="badge bg-soft-info text-info">{customer.order_count}</span></td>
                                                                            <td><span className="text-muted">{customer.last_order_date ? new Date(customer.last_order_date).toLocaleDateString('en-IN') : '—'}</span></td>
                                                                        </tr>
                                                                    ))
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="modal-footer bg-white" style={{ borderTop: "1px solid #e5e7eb", borderRadius: "0 0 20px 20px", padding: "16px 24px" }}>
                                    <button type="button" className="btn btn-light px-4" onClick={closeProductModal}>Close</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Modal Animation */}
                <style>{`
          @keyframes slideIn {
            from { transform: translateY(-20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
          }
        `}</style>
            </div>
        </div>
    );
};

export default ProductReports;
