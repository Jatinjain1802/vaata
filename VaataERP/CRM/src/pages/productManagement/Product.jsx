import React, { useState, useEffect, useRef } from "react";
import DataTable from "react-data-table-component";
import axios from "axios";
import AddProduct from "./addProduct";
import { showSuccessToast, showErrorToast } from "../../utils/customToast";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import Select from "react-select";
import usePermission from "../../hooks/usePermission";

const Product = () => {
  // Permission control for product module
  const { canCreate, canUpdate, canDelete } = usePermission('product');

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [search, setSearch] = useState("");
  // Filter States
  // Filter States
  const [statusFilter, setStatusFilter] = useState([]);
  const [tempStatusFilter, setTempStatusFilter] = useState([]);
  const [productFilter, setProductFilter] = useState([]);
  const [tempProductFilter, setTempProductFilter] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState([]);
  const [tempCategoryFilter, setTempCategoryFilter] = useState([]);

  // Computed Options for Filters
  const uniqueProducts = [...new Set(products.map((p) => p.product_name))].sort();
  const uniqueCategories = [...new Set(products.map((p) => p.category_name))].sort();
  const [deleteId, setDeleteId] = useState(null);
  const [deleteName, setDeleteName] = useState("");

  // Bulk Upload State
  const [bulkFile, setBulkFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResults, setUploadResults] = useState(null);
  const fileInputRef = useRef(null);
  const [categories, setCategories] = useState([]);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const validTypes = [
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/vnd.ms-excel",
      ];
      // Check extension as fallback
      if (validTypes.includes(file.type) || file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
        setBulkFile(file);
      } else {
        showErrorToast("Please upload a valid Excel file (.xlsx, .xls).");
      }
    }
  };

  const handleFileChange = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const validExtensions = [".xlsx", ".xls", ".csv"];
      const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf("."));

      if (validExtensions.includes(fileExtension)) {
        setBulkFile(file);
      } else {
        showErrorToast("Please upload a valid CSV or Excel file (.csv, .xlsx, .xls).");
        if (e.target) {
          e.target.value = "";
        }
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    }
  };

  // Function to trigger file input
  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    } else {
      const input = document.getElementById("bulk_file_input");
      if (input) {
        input.click();
      }
    }
  };

  // Helper function to cleanup modal backdrop
  const cleanupModalBackdrop = () => {
    setTimeout(() => {
      const backdrops = document.querySelectorAll('.modal-backdrop');
      backdrops.forEach(backdrop => backdrop.remove());
      document.body.classList.remove('modal-open');
      document.body.style.overflow = '';
      document.body.style.paddingRight = '';
    }, 100);
  };

  // Find category by name (case insensitive)
  const findCategoryByName = (categoryName) => {
    if (!categoryName) return null;
    const normalizedName = categoryName.trim();
    return categories.find(
      cat => cat.name && cat.name.toLowerCase() === normalizedName.toLowerCase()
    );
  };

  // Create category if it doesn't exist
  const createCategoryIfNotExists = async (categoryName) => {
    if (!categoryName || !categoryName.trim()) return null;

    const normalizedName = categoryName.trim();

    // Check if category already exists (case insensitive)
    const existingCategory = findCategoryByName(normalizedName);
    if (existingCategory) {
      return existingCategory.category_id;
    }

    try {
      // Create new category
      const response = await axios.post(
        "http://localhost:7000/api/categories/create",
        { name: normalizedName, is_active: 1 },
        { withCredentials: true }
      );

      if (response.data.success && response.data.category_id) {
        // Refresh categories list
        await fetchCategories();
        return response.data.category_id;
      }
      return null;
    } catch (err) {
      console.error("Error creating category:", err);
      return null;
    }
  };

  // Validate product record
  const validateProductRecord = (record, rowIndex) => {
    const errors = [];

    // Extract product name (handle different column names)
    const productName = record.product_name || record.ProductName || record["Product Name"] || record.name || record.Name || "";

    // Extract category name (handle different column names)
    const categoryName = record.category_name || record.CategoryName || record["Category Name"] || record.category || record.Category || "";

    // Check Product Name
    if (!productName || productName.trim() === "") {
      errors.push("Missing Product Name");
    }

    // Check Category Name
    if (!categoryName || categoryName.trim() === "") {
      errors.push("Missing Category Name");
    }

    return {
      isValid: errors.length === 0,
      errors,
      data: {
        product_name: productName.trim(),
        category_name: categoryName.trim(),
        product_code: record.product_code || record.ProductCode || record["Product Code"] || record.code || record.Code || "",
        brand_name: record.brand_name || record.BrandName || record["Brand Name"] || record.brand || record.Brand || "",
        stock_quantity: parseInt(record.stock_quantity || record.StockQuantity || record["Stock Quantity"] || record.stock || record.Stock || 0),
        original_price: parseFloat(record.original_price || record.OriginalPrice || record["Original Price"] || record.price || record.Price || 0),
        discount_percentage: parseFloat(record.discount_percentage || record.DiscountPercentage || record["Discount Percentage"] || record.discount || record.Discount || 0),
        description: record.description || record.Description || "",
      }
    };
  };

  const handleBulkSubmit = async () => {
    if (!bulkFile) {
      showErrorToast("Please select a file to upload");
      return;
    }

    setUploading(true);
    try {
      const fileExtension = bulkFile.name.toLowerCase().substring(bulkFile.name.lastIndexOf("."));
      let jsonData = [];

      // Use XLSX library for both CSV and Excel files
      if (fileExtension === ".csv") {
        const text = await bulkFile.text();
        const workbook = XLSX.read(text, { type: "string" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        jsonData = XLSX.utils.sheet_to_json(worksheet);
      } else {
        const data = await bulkFile.arrayBuffer();
        const workbook = XLSX.read(data, { type: "array" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        jsonData = XLSX.utils.sheet_to_json(worksheet);
      }

      if (jsonData.length === 0) {
        showErrorToast("File is empty or has no data rows!");
        setUploading(false);
        return;
      }

      // Ensure categories are loaded
      if (categories.length === 0) {
        await fetchCategories();
      }

      // Validate and process records
      const results = {
        success: [],
        failed: []
      };

      // Process each record
      for (let i = 0; i < jsonData.length; i++) {
        const record = jsonData[i];
        const validation = validateProductRecord(record, i + 2); // +2 because row 1 is header

        // Only process if validation passes (Product Name and Category Name are valid)
        if (validation.isValid) {
          try {
            // Find or create category
            let categoryId = null;
            const categoryName = validation.data.category_name;

            // Check if category exists (case insensitive)
            const existingCategory = findCategoryByName(categoryName);
            if (existingCategory) {
              categoryId = existingCategory.category_id;
            } else {
              // Create new category
              categoryId = await createCategoryIfNotExists(categoryName);
              if (!categoryId) {
                results.failed.push({
                  row: i + 2,
                  product_name: validation.data.product_name,
                  category_name: categoryName,
                  reason: "Failed to create category",
                });
                continue;
              }
            }

            // Prepare product data
            const productData = {
              product_code: validation.data.product_code || "",
              product_name: validation.data.product_name,
              brand_name: validation.data.brand_name || "",
              category_id: categoryId,
              stock_quantity: validation.data.stock_quantity || 0,
              original_price: validation.data.original_price || 0,
              discount_percentage: validation.data.discount_percentage || 0,
              description: validation.data.description || "",
            };

            // Calculate selling price
            productData.selling_price = productData.original_price -
              (productData.original_price * productData.discount_percentage / 100);

            // Create FormData for API
            const formData = new FormData();
            Object.entries(productData).forEach(([key, value]) => {
              if (value !== null && value !== undefined && value !== "") {
                formData.append(key, value);
              }
            });

            const response = await axios.post("http://localhost:7000/api/products/create", formData, {
              headers: { "Content-Type": "multipart/form-data" },
              withCredentials: true,
            });

            // Add to success list
            results.success.push({
              row: i + 2,
              product_name: productData.product_name,
              category_name: categoryName,
            });
          } catch (err) {
            console.error(`Row ${i + 2} - Error:`, err.response?.data || err.message);
            const errorMsg = err.response?.data?.message || err.message || "Unknown error";
            // Add to failed list with error reason
            results.failed.push({
              row: i + 2,
              product_name: validation.data.product_name || "N/A",
              category_name: validation.data.category_name || "N/A",
              reason: errorMsg,
            });
          }
        } else {
          // Validation failed - skip this row and add to failed list
          console.warn(`Row ${i + 2} - Validation failed:`, validation.errors);
          results.failed.push({
            row: i + 2,
            product_name: record.product_name || record.ProductName || record["Product Name"] || "N/A",
            category_name: record.category_name || record.CategoryName || record["Category Name"] || "N/A",
            reason: validation.errors.join(", "),
          });
        }
      }

      setUploadResults(results);
      setBulkFile(null);

      // Close upload modal and cleanup backdrop
      const modalEl = document.getElementById("bulk_upload_modal");
      if (modalEl) {
        const modal = window.bootstrap.Modal.getInstance(modalEl);
        if (modal) {
          modal.hide();
          modalEl.addEventListener('hidden.bs.modal', () => {
            cleanupModalBackdrop();
          }, { once: true });
        }
      }

      // Show results modal
      if (results.failed.length === 0) {
        // All successful - show success modal
        const successModalEl = document.getElementById("bulk_upload_success_modal");
        if (successModalEl) {
          const successModal = new window.bootstrap.Modal(successModalEl);
          successModal.show();
        }
      } else {
        // Some failed - show error modal
        const errorModalEl = document.getElementById("bulk_upload_error_modal");
        if (errorModalEl) {
          const errorModal = new window.bootstrap.Modal(errorModalEl);
          errorModal.show();
        }
      }

      // Refresh products list after a short delay
      setTimeout(() => {
        fetchProducts();
        fetchCategories();
      }, 500);

    } catch (err) {
      console.error("Error processing bulk upload:", err);
      showErrorToast("Error processing file: " + (err.message || "Unknown error"));
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem("data");
    if (stored) {
      const user = JSON.parse(stored);
    }
  }, []);






  //  Fetch products from API
  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  // Clean up modal backdrop when modals are closed
  useEffect(() => {
    const bulkUploadModal = document.getElementById('bulk_upload_modal');
    const successModal = document.getElementById('bulk_upload_success_modal');
    const errorModal = document.getElementById('bulk_upload_error_modal');

    const handleModalHidden = () => {
      cleanupModalBackdrop();
    };

    const handleModalShown = () => {
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setBulkFile(null);
    };

    if (bulkUploadModal) {
      bulkUploadModal.addEventListener('hidden.bs.modal', handleModalHidden);
      bulkUploadModal.addEventListener('shown.bs.modal', handleModalShown);
    }
    if (successModal) {
      successModal.addEventListener('hidden.bs.modal', handleModalHidden);
    }
    if (errorModal) {
      errorModal.addEventListener('hidden.bs.modal', handleModalHidden);
    }

    return () => {
      if (bulkUploadModal) {
        bulkUploadModal.removeEventListener('hidden.bs.modal', handleModalHidden);
        bulkUploadModal.removeEventListener('shown.bs.modal', handleModalShown);
      }
      if (successModal) {
        successModal.removeEventListener('hidden.bs.modal', handleModalHidden);
      }
      if (errorModal) {
        errorModal.removeEventListener('hidden.bs.modal', handleModalHidden);
      }
    };
  }, []);

  // Fetch categories for bulk upload validation
  const fetchCategories = async () => {
    try {
      const res = await axios.get("http://localhost:7000/api/categories/get", {
        withCredentials: true,
      });
      setCategories(res.data || []);
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await axios.get("http://localhost:7000/api/products/get", { withCredentials: true });
      setProducts(res.data);
    } catch (err) {
      console.error("Error fetching products:", err);
    } finally {
      setLoading(false);
    }
  };

  // Delete product
  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      await axios.delete(`http://localhost:7000/api/products/delete/${deleteId}`, {
        withCredentials: true,
      });

      setProducts((prev) => prev.filter((p) => p.id !== deleteId));

      showSuccessToast("Product deleted successfully!");

      // close modal
      const modalEl = document.getElementById("delete_modal");
      const modal = window.bootstrap.Modal.getInstance(modalEl);
      modal?.hide();

      // reset
      setDeleteId(null);
      setDeleteName("");

    } catch (err) {
      console.error("Delete error:", err);
      showErrorToast("Failed to delete product!");
    }
  };



  // Edit product
  const handleSave = async (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("product_name", selectedProduct.product_name);
    formData.append("original_price", selectedProduct.original_price);
    formData.append("discount_percentage", selectedProduct.discount_percentage);
    formData.append("description", selectedProduct.description);

    // Agar nayi image choose hui hai to add karo
    if (selectedProduct.newImage) {
      formData.append("product_images", selectedProduct.newImage);
    }

    try {
      await axios.put(
        `http://localhost:7000/api/products/update/${selectedProduct.product_code}`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          withCredentials: true,
        }
      );
      fetchProducts();
      // ✅ Toast
      showSuccessToast("Product updated successfully!");

      // ✅ Modal band karo
      const modalEl = document.getElementById("edit_modal");
      const modal = window.bootstrap.Modal.getInstance(modalEl);
      modal.hide();



    } catch (err) {
      console.error("Error updating product:", err);
      showErrorToast("Failed to update product!");
    }
  };


  // Handle edit form input change
  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setSelectedProduct((prev) => ({ ...prev, [name]: value }));
  };

  const handleToggleStatus = async (product, newStatus) => {
    try {
      await axios.put(`http://localhost:7000/api/products/status/${product.id}`, {
        is_active: newStatus,
      }, { withCredentials: true });

      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_active: newStatus } : p
        )
      );

      showSuccessToast(
        newStatus === 1
          ? `${product.product_name} Activated Successfully!`
          : `${product.product_name} Deactivated Successfully!`
      );
    } catch (err) {
      console.error("Error updating product status:", err);
      showErrorToast("Failed to update status!");
    }
  };

  // Filter Logic Handlers
  const submitFilters = () => {
    setStatusFilter(tempStatusFilter);
    setProductFilter(tempProductFilter);
    setCategoryFilter(tempCategoryFilter);
    const offcanvasEl = document.getElementById("filter_offcanvas");
    if (offcanvasEl) {
      const bsOffcanvas = window.bootstrap?.Offcanvas?.getInstance(offcanvasEl) || new window.bootstrap.Offcanvas(offcanvasEl);
      bsOffcanvas?.hide();
    }
  };

  const handleFilterReset = () => {
    setTempStatusFilter([]);
    setStatusFilter([]);
    setTempProductFilter([]);
    setProductFilter([]);
    setTempCategoryFilter([]);
    setCategoryFilter([]);
  };


  // Helper function
  const SERVER_URL = import.meta.env.VITE_SERVER_URL || '';

  const handleEdit = (product) => {
    setSelectedProduct(product);
    const modalEl = document.getElementById('edit_modal');
    if (modalEl) {
      const modal = new window.bootstrap.Modal(modalEl);
      modal.show();
    }
  };

  const getProductImage = (product) => {
    if (!product?.product_images || product.product_images === "") {
      return "assets/img/placeholder-product.png";
    }
    const folder = "products";
    return `${SERVER_URL}/uploads/${folder}/${product.product_images
      }?t=${new Date().getTime()}`;
  };

  // Filtered data
  // Filtered data
  const filteredProducts = products.filter((item) => {
    // Search Filter
    const searchLower = search.toLowerCase();
    const matchesSearch =
      item.product_name?.toLowerCase().includes(searchLower) ||
      item.brand_name?.toLowerCase().includes(searchLower) ||
      item.category_name?.toLowerCase().includes(searchLower) ||
      item.description?.toLowerCase().includes(searchLower);

    // Status Filter
    let matchesStatus = true;
    if (statusFilter.length > 0) {
      const status = item.is_active === 1 ? "Active" : "Inactive";
      if (!statusFilter.includes(status)) matchesStatus = false;
    }

    // Product Name Filter
    let matchesProduct = true;
    if (productFilter.length > 0) {
      if (!productFilter.includes(item.product_name)) matchesProduct = false;
    }

    // Category Filter
    let matchesCategory = true;
    if (categoryFilter.length > 0) {
      if (!categoryFilter.includes(item.category_name)) matchesCategory = false;
    }

    return matchesSearch && matchesStatus && matchesProduct && matchesCategory;
  });
  // Export Functions
  const exportToPDF = () => {
    if (filteredProducts.length === 0) {
      showErrorToast("No data available to export!");
      return;
    }

    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.text("Product List", 14, 15);

    autoTable(doc, {
      startY: 22,
      head: [["S.No", "Product Name", "Product Code", "Category", "Brand", "Price", "Stock", "Status"]],
      body: filteredProducts.map((p, index) => [
        index + 1,
        p.product_name,
        p.product_code,
        p.category_name,
        p.brand_name,
        `₹${p.selling_price}`,
        p.stock_quantity,
        p.is_active === 1 ? "Active" : "Inactive",
      ]),
      styles: {
        fontSize: 10,
        cellPadding: 4,
        overflow: "linebreak",
        lineWidth: 0.1,
      },
      headStyles: {
        fillColor: [41, 128, 185],
        textColor: 255,
        fontStyle: "bold",
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: 20, halign: "center" },   // S.No
        1: { cellWidth: 55 },                       // Product Name
        2: { cellWidth: 60 },                       // Product Code
        3: { cellWidth: 35, halign: "center" },     // Category
        4: { cellWidth: 30, halign: "center" },     // Brand
        5: { cellWidth: 30, halign: "right" },      // Price
        6: { cellWidth: 25, halign: "center" },     // Stock
        7: { cellWidth: 25, halign: "center" },     // Status
      },
      alternateRowStyles: {
        fillColor: [245, 247, 250],
      },
      margin: { left: 14, right: 14 },
    });

    doc.save("Products.pdf");

    // ✅ TOAST
    showSuccessToast("PDF exported successfully!");
  };
  const exportToExcel = () => {
    if (filteredProducts.length === 0) {
      showErrorToast("No data available to export!");
      return;
    }

    const worksheet = XLSX.utils.json_to_sheet(filteredProducts);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Products");

    XLSX.writeFile(workbook, "Products.xlsx");

    // ✅ TOAST
    showSuccessToast("Excel exported successfully!");
  };

  const columns = [
    {
      name: "S.No",
      selector: (row, index) => index + 1,
      width: "70px",
    },
    {
      name: "Product Name",
      cell: (row) => (
        <div className="d-flex align-items-center gap-2">
          <img
            src={getProductImage(row)}
            alt="product"
            className="rounded"
            style={{ width: "30px", height: "30px", objectFit: "contain" }}
            onError={(e) => {
              if (!e.currentTarget.src.includes("placeholder-product.png")) {
                e.currentTarget.src = "assets/img/placeholder-product.png";
              }
            }}
          />
          <span className="fw-medium">{row.product_name}</span>
        </div>
      ),
      width: "250px",
    },
    {
      name: "Product Code",
      cell: (row) => (
        <span className="badge bg-soft-primary text-primary" style={{ fontWeight: 600, pointerEvents: "none", whiteSpace: "normal", wordBreak: "break-all", maxWidth: "100%", lineHeight: 1.4 }}>
          {row.product_code}
        </span>
      ),
      sortable: true,
      width: "150px",
    },
    {
      name: "Category",
      cell: (row) => (
        <span className="badge bg-soft-info text-info" style={{ fontWeight: 600 }}>
          {row.category_name}
        </span>
      ),
      sortable: true,
      width: "150px",
    },
    {
      name: "Brand",
      selector: (row) => row.brand_name,
      sortable: true,
      width: "150px",
    },
    {
      name: "Price",
      cell: (row) => (
        <span className="fw-bold">₹{row.selling_price}</span>
      ),
      sortable: true,
      width: "120px",
    },
    {
      name: "Stock",
      sortable: true,
      cell: (row) => (
        <span
          className={`badge ${row.stock_quantity < 10
            ? "bg-soft-danger text-danger"
            : "bg-soft-success text-success"
            }`}
          style={{ fontWeight: 600 }}
        >
          {row.stock_quantity}
        </span>
      ),
      width: "100px",
    },
    {
      name: "Status",
      selector: (row) => (row.is_active === 1 ? "Active" : "Inactive"),
      sortable: true,
      cell: (row) => (
        <div className="form-check form-switch">
          <input
            className="form-check-input"
            type="checkbox"
            checked={row.is_active === 1}
            onChange={(e) => {
              if (!canUpdate) {
                e.preventDefault();
                showErrorToast('You do not have permission to change product status');
                return;
              }
              handleToggleStatus(row, row.is_active === 1 ? 0 : 1);
            }}
            disabled={!canUpdate}
            style={{
              cursor: !canUpdate ? 'not-allowed' : 'pointer',
              opacity: !canUpdate ? 0.5 : 1
            }}
          />
        </div>
      ),
      width: "100px",
    },
    {
      name: "Action",
      width: "150px",
      center: true,
      cell: (row) => (
        <div className="d-flex action-item">
          <button
            className={`dropdown-item d-flex align-items-center me-2 ${!canUpdate ? 'disabled' : ''}`}
            onClick={(e) => {
              if (!canUpdate) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not have permission to edit products');
                return;
              }
              handleEdit(row);
            }}
            disabled={!canUpdate}
            title={canUpdate ? "Edit" : "No permission to edit"}
            style={{
              opacity: !canUpdate ? 0.5 : 1,
              cursor: !canUpdate ? 'not-allowed' : 'pointer',
              pointerEvents: !canUpdate ? 'none' : 'auto'
            }}
          >
            <i className="isax isax-edit"></i>
          </button>
          <button
            className="dropdown-item d-flex align-items-center me-2"
            data-bs-toggle="modal"
            data-bs-target="#view_modal"
            onClick={() => setSelectedProduct(row)}
            title="View"
          >
            <i className="isax isax-eye"></i>
          </button>
          <button
            className={`dropdown-item d-flex align-items-center ${!canDelete ? 'disabled' : ''}`}
            data-bs-toggle={canDelete ? "modal" : undefined}
            data-bs-target={canDelete ? "#delete_modal" : undefined}
            onClick={(e) => {
              if (!canDelete) {
                e.preventDefault();
                e.stopPropagation();
                showErrorToast('You do not  have permission to delete products');
                return;
              }
              setDeleteId(row.id);
              setDeleteName(row.product_name);
            }}
            disabled={!canDelete}
            title={canDelete ? "Delete" : "No permission to delete"}
            style={{
              opacity: !canDelete ? 0.5 : 1,
              cursor: !canDelete ? 'not-allowed' : 'pointer',
              pointerEvents: !canDelete ? 'none' : 'auto'
            }}
          >
            <i className="isax isax-trash"></i>
          </button>
        </div>
      ),
    },
  ];

  const customStyles = {
    table: {
      style: {
        border: "1px solid #e5e7eb",
        borderRadius: "4px",
        backgroundColor: "#fff",
      },
    },
    headCells: {
      style: {
        backgroundColor: "#f9fafb",
        color: "#111827",
        fontWeight: "600",
        fontSize: "14px",
        borderBottom: "1px solid #e5e7eb",
        paddingTop: "4px",
        paddingBottom: "4px",
        lineHeight: "1.2",
      },
    },
    rows: {
      style: {
        borderBottom: "1px solid #f1f1f1",
        fontSize: "14px",
      },
    },
    cells: {
      style: {
        paddingTop: "12px",
        paddingBottom: "12px",
      },
    },
    pagination: {
      style: {
        borderTop: "1px solid #e5e7eb",
        backgroundColor: "#fff",
        padding: "10px",
      },
    },
  };

  return (
    <div className="page-wrapper">
      <div className="content content-two">
        <div className="card">
          <div className="card-header d-flex align-items-center justify-content-between">
            <h5 className="mb-0"><i className="isax isax-box5 me-2"></i>Products</h5>
          </div>
          <div className="card-body">

            {/* Page Header */}
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-3 mb-2">
              <div className="d-flex align-items-center flex-wrap gap-2">
                <div className="position-relative">
                  <input
                    type="text"
                    className="form-control ps-5"
                    placeholder="Search..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"></i>
                </div>
                <button
                  className="btn btn-outline-white fw-normal d-inline-flex align-items-center"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#filter_offcanvas"
                >
                  <i className="isax isax-filter me-1"></i> Filter
                </button>
              </div>
              <div className="d-flex my-xl-auto right-content align-items-center flex-wrap gap-2">
                <div className="d-flex gap-2">
                  <button onClick={exportToPDF} className="btn btn-outline-danger d-flex align-items-center">
                    <i className="isax isax-document me-2"></i> Export PDF
                  </button>
                  <button onClick={exportToExcel} className="btn btn-outline-success d-flex align-items-center">
                    <i className="isax isax-document-text me-2"></i> Export Excel
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-primary d-flex align-items-center"
                  onClick={(e) => {
                    if (!canCreate) {
                      showErrorToast('You do not have permission to add products');
                      return;
                    }
                    // Open modal if permission granted
                    const modal = new bootstrap.Modal(document.getElementById('add_modal'));
                    modal.show();
                  }}
                  disabled={!canCreate}
                  style={{
                    opacity: !canCreate ? 0.7 : 1,
                    cursor: !canCreate ? 'not-allowed' : 'pointer'
                  }}
                >
                  <i className="isax isax-add-circle5 me-1"></i>
                  Add Product
                </button>
                <button
                  className="btn btn-outline-primary d-flex align-items-center"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (!canCreate) {
                      showErrorToast('You do not have permission to add products');
                      return;
                    }
                    const modalEl = document.getElementById("bulk_upload_modal");
                    if (modalEl) {
                      if (window.bootstrap && window.bootstrap.Modal) {
                        let modal = window.bootstrap.Modal.getInstance(modalEl);
                        if (!modal) {
                          modal = new window.bootstrap.Modal(modalEl);
                        }
                        modal.show();
                      } else {
                        modalEl.classList.add('show');
                        modalEl.style.display = 'block';
                        document.body.classList.add('modal-open');
                      }
                    }
                  }}
                  disabled={!canCreate}
                  style={{
                    opacity: !canCreate ? 0.7 : 1,
                    cursor: !canCreate ? 'not-allowed' : 'pointer'
                  }}
                >
                  <i className="isax isax-import me-1"></i>Bulk Upload
                </button>

              </div>
            </div>

            {/* DataTable */}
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
              highlightOnHover
              responsive
              noDataComponent={<div className="text-center py-4"><p className="text-muted">No products found</p></div>}
              customStyles={customStyles}
            />
          </div>
        </div>
      </div>
      {/* View Modal */}
      <div
        className="modal fade"
        id="view_modal"
        tabIndex="-1"
        aria-hidden="true"
      >
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content border-0 shadow-lg rounded-4">

            {/* Header */}
            <div
              className="modal-header justify-content-between px-4"
              style={{ backgroundColor: "#f7f4f4" }}
            >
              <h5 className="modal-title fw-bold text-black">Product Details</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>


            <div className="modal-body px-4">

              {selectedProduct && (
                <div className="row g-4">

                  {/* LEFT FIXED IMAGE SECTION FULL HEIGHT */}
                  <div className="col-md-5">
                    <div
                      className="p-3 rounded-4 h-100 d-flex flex-column align-items-center justify-content-start"
                      style={{ background: "#f8f9fa" }}
                    >
                      <img
                        src={getProductImage(selectedProduct)}
                        alt="product"
                        className="img-fluid rounded-3 mb-3"
                        style={{
                          height: "180px",
                          width: "100%",
                          objectFit: "cover",
                        }}
                        onError={(e) => {
                          if (!e.currentTarget.src.includes("fallback-image.jpg")) {
                            e.currentTarget.src = "/fallback-image.jpg";
                          }
                        }}
                      />

                      <h5 className="fw-bold text-center mb-1">
                        {selectedProduct.product_name}
                      </h5>

                      <p className="text-muted text-center small mb-0">
                        ID: {selectedProduct.product_code}
                      </p>
                    </div>
                  </div>

                  {/* RIGHT DETAILS SECTION COMPACT WITH ICON BG ONLY */}
                  <div className="col-md-7">

                    <div className="row g-3">

                      {/* CATEGORY */}
                      <div className="col-6">
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                            style={{ width: 42, height: 42, background: "#f6f9fdff" }}
                          >
                            <i
                              className="fa-solid fa-layer-group"
                              style={{
                                fontSize: 15,
                                color: "transparent",
                                WebkitTextStroke: "1px red",
                              }}
                            />
                          </div>
                          <div>
                            <small className="text-muted">Category</small>
                            <div className="fw-bold">{selectedProduct.category_name}</div>
                          </div>
                        </div>
                      </div>

                      {/* STOCK */}
                      <div className="col-6">
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                            style={{ width: 42, height: 42, background: "#f8f9fa" }}
                          >
                            <i
                              className="fa-solid fa-box"
                              style={{
                                fontSize: 15,
                                color: "transparent",
                                WebkitTextStroke: "1px red",
                              }}
                            />
                          </div>
                          <div>
                            <small className="text-muted">Stock</small>
                            <div className="fw-bold">{selectedProduct.stock_quantity}</div>
                          </div>
                        </div>
                      </div>

                      {/* PRICE */}
                      <div className="col-6">
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                            style={{ width: 42, height: 42, background: "#f8f9fa" }}
                          >
                            <i
                              className="fa-solid fa-indian-rupee-sign"
                              style={{
                                fontSize: 15,
                                color: "transparent",
                                WebkitTextStroke: "1px red",
                              }}
                            />
                          </div>
                          <div>
                            <small className="text-muted">Price</small>
                            <div className="fw-bold">₹{selectedProduct.original_price}</div>
                          </div>
                        </div>
                      </div>

                      {/* DISCOUNT */}
                      <div className="col-6">
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                            style={{ width: 42, height: 42, background: "#f8f9fa" }}
                          >
                            <i
                              className="fa-solid fa-percent"
                              style={{
                                fontSize: 15,
                                color: "transparent",
                                WebkitTextStroke: "1px red",
                              }}
                            />
                          </div>
                          <div>
                            <small className="text-muted">Discount</small>
                            <div className="fw-bold">{selectedProduct.discount_percentage}%</div>
                          </div>
                        </div>
                      </div>

                      {/* SELLING PRICE */}
                      <div className="col-12">
                        <div className="d-flex align-items-center gap-3">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center shadow-sm"
                            style={{ width: "38px", height: "38px", background: "#f8f9fa" }}
                          >
                            <i
                              className="fa-solid fa-wallet"
                              style={{
                                fontSize: 15,
                                color: "transparent",
                                WebkitTextStroke: "1px red",
                              }}
                            />
                          </div>
                          <div>
                            <small className="text-muted">Selling Price</small>
                            <div className="fw-bold text-success">
                              ₹{selectedProduct.selling_price}
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>


                    {/* DESCRIPTION BELOW */}
                    <div className="mt-4">
                      <small
                        className="text-muted"
                        style={{ fontSize: "14px" }}
                      >
                        Description
                      </small>

                      <div
                        className="bg-light p-3 rounded border mt-1"
                        style={{ fontWeight: "600", fontSize: "14px", lineHeight: "20px" }}
                      >
                        {selectedProduct.description}
                      </div>
                    </div>



                  </div>


                </div>
              )}

            </div>
          </div>
        </div>
      </div>


      {/* Add Product Modal */}
      <div className="modal fade" id="add_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <div className="modal-header">
              <h5 className="modal-title">Add New Product</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body">
              {/* Render AddProduct component here */}
              <AddProduct onProductAdded={fetchProducts} />
            </div>
          </div>
        </div>
      </div>

      {/* Delete Modal */}
      <div className="modal fade" id="delete_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">
              <div className="mb-3">
                <img src="assets/img/icons/delete.svg" alt="delete" />
              </div>
              <h6 className="mb-1">Delete Product</h6>
              <p className="mb-3">
                Are you sure, you want to delete ?
              </p>
              <div className="d-flex justify-content-center">
                <button
                  type="button"
                  className="btn btn-outline-white me-3"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  data-bs-dismiss="modal"
                  onClick={handleDelete}
                >
                  Yes, Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <div className="modal fade" id="edit_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content">
            <form onSubmit={handleSave} encType="multipart/form-data">
              <div className="modal-header">
                <h5 className="modal-title">Edit Product</h5>
                <button
                  type="button"
                  className="btn-close"
                  id="closeEditModal"
                  data-bs-dismiss="modal"
                ></button>
              </div>

              <div className="modal-body">
                <div className="row">
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Product Image</label>
                    <input
                      type="file"
                      name="product_images"
                      className="form-control"
                      accept="image/*"
                      onChange={(e) =>
                        setSelectedProduct((prev) => ({
                          ...prev,
                          newImage: e.target.files[0],
                        }))
                      }
                    />
                  </div>
                  {/* Product Name */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Product Name</label>
                    <input
                      type="text"
                      name="product_name"
                      value={selectedProduct?.product_name || ""}
                      onChange={handleEditChange}
                      className="form-control"
                      placeholder="Enter product name"
                    />
                  </div>



                  <div className="col-md-4 mb-3">
                    <label className="form-label">Brand Name</label>
                    <input
                      type="text"
                      name="brand_name"
                      value={selectedProduct?.brand_name || ""}
                      onChange={handleEditChange}
                      className="form-control"
                      placeholder="Enter brand name"
                      disabled
                    />
                  </div>

                  {/* Price */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Original Price</label>
                    <input
                      type="number"
                      name="original_price"
                      value={selectedProduct?.original_price || ""}
                      onChange={handleEditChange}
                      className="form-control"
                      placeholder="Enter price"
                    />
                  </div>

                  {/* Discount */}
                  <div className="col-md-4 mb-3">
                    <label className="form-label">Discount %</label>
                    <input
                      type="number"
                      name="discount_percentage"
                      value={selectedProduct?.discount_percentage || ""}
                      onChange={handleEditChange}
                      className="form-control"
                      placeholder="Enter discount"
                    />
                  </div>

                  {/* Description - full width */}
                  <div className="col-md-12 mb-3">
                    <label className="form-label">Description</label>
                    <textarea
                      name="description"
                      value={selectedProduct?.description || ""}
                      onChange={handleEditChange}
                      className="form-control"
                      placeholder="Enter description"
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="submit" className="btn btn-primary">
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Filter Offcanvas */}
      <div
        className="offcanvas offcanvas-offset offcanvas-end"
        tabIndex="-1"
        id="filter_offcanvas"
        aria-labelledby="filterOffcanvasLabel"
      >
        <div className="offcanvas-header d-block pb-0">
          <div className="border-bottom d-flex align-items-center justify-content-between pb-3">
            <h6 className="offcanvas-title">Filter Products</h6>
            <button
              type="button"
              className="btn-close btn-close-modal custom-btn-close"
              data-bs-dismiss="offcanvas"
              aria-label="Close"
            >
              <i className="fa-solid fa-x"></i>
            </button>
          </div>
        </div>

        <div className="offcanvas-body pt-3">
          {/* Product Name Filter */}
          <div className="mb-3">
            <label className="form-label">Product Name</label>
            <Select
              isMulti
              options={uniqueProducts.map((p) => ({ value: p, label: p }))}
              value={uniqueProducts
                .filter((p) => tempProductFilter.includes(p))
                .map((p) => ({ value: p, label: p }))}
              onChange={(selected) => {
                setTempProductFilter(selected ? selected.map((s) => s.value) : []);
              }}
              placeholder="Select Product..."
              classNamePrefix="react-select"
              styles={{
                control: (base) => ({
                  ...base,
                  borderColor: "#e5e7eb",
                  boxShadow: "none",
                  "&:hover": { borderColor: "var(--bs-primary)" },
                }),
                multiValue: (base) => ({
                  ...base,
                  backgroundColor: "rgba(var(--bs-primary-rgb), 0.1)",
                  borderRadius: "4px",
                }),
                multiValueLabel: (base) => ({
                  ...base,
                  color: "var(--bs-primary)",
                  fontWeight: "500",
                }),
                menu: (base) => ({
                  ...base,
                  zIndex: 9999,
                }),
              }}
            />
          </div>

          {/* Category Filter */}
          <div className="mb-3">
            <label className="form-label">Category</label>
            <Select
              isMulti
              options={uniqueCategories.map((c) => ({ value: c, label: c }))}
              value={uniqueCategories
                .filter((c) => tempCategoryFilter.includes(c))
                .map((c) => ({ value: c, label: c }))}
              onChange={(selected) => {
                setTempCategoryFilter(selected ? selected.map((s) => s.value) : []);
              }}
              placeholder="Select Category..."
              classNamePrefix="react-select"
              styles={{
                control: (base) => ({
                  ...base,
                  borderColor: "#e5e7eb",
                  boxShadow: "none",
                  "&:hover": { borderColor: "var(--bs-primary)" },
                }),
                multiValue: (base) => ({
                  ...base,
                  backgroundColor: "rgba(var(--bs-primary-rgb), 0.1)",
                  borderRadius: "4px",
                }),
                multiValueLabel: (base) => ({
                  ...base,
                  color: "var(--bs-primary)",
                  fontWeight: "500",
                }),
                menu: (base) => ({
                  ...base,
                  zIndex: 9999,
                }),
              }}
            />
          </div>
          {/* Status Filter */}
          <div className="mb-3">
            <label className="form-label">Status</label>
            <Select
              isMulti
              options={[
                { value: "Active", label: "Active" },
                { value: "Inactive", label: "Inactive" },
              ]}
              value={
                tempStatusFilter.length > 0
                  ? [
                    { value: "Active", label: "Active" },
                    { value: "Inactive", label: "Inactive" },
                  ].filter((s) => tempStatusFilter.includes(s.value))
                  : []
              }
              onChange={(selected) => {
                setTempStatusFilter(selected ? selected.map((s) => s.value) : []);
              }}
              placeholder="Select Status..."
              classNamePrefix="react-select"
              styles={{
                control: (base) => ({
                  ...base,
                  borderColor: "#e5e7eb",
                  boxShadow: "none",
                  "&:hover": { borderColor: "var(--bs-primary)" },
                }),
                multiValue: (base) => ({
                  ...base,
                  backgroundColor: "rgba(var(--bs-primary-rgb), 0.1)",
                  borderRadius: "4px",
                }),
                multiValueLabel: (base) => ({
                  ...base,
                  color: "var(--bs-primary)",
                  fontWeight: "500",
                }),
                menu: (base) => ({
                  ...base,
                  zIndex: 9999,
                }),
              }}
            />
          </div>
        </div>

        <div className="offcanvas-footer">
          <div className="row g-2">
            <div className="col-6">
              <button
                className="btn btn-outline-white w-100"
                onClick={handleFilterReset}
              >
                Reset
              </button>
            </div>

            <div className="col-6">
              <button
                className="btn btn-primary w-100"
                onClick={submitFilters}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      <div className="modal fade" id="delete_modal" tabIndex="-1">
        <div className="modal-dialog modal-dialog-centered modal-sm">
          <div className="modal-content">
            <div className="modal-body text-center">

              <img src="assets/img/icons/delete.svg" alt="delete" className="mb-2" />

              <h6 className="mb-1">Delete Product</h6>

              <p className="mb-3">
                Are you sure you want to delete{" "}
                <strong>{deleteName}</strong>?
              </p>

              <div className="d-flex justify-content-center">
                <button
                  type="button"
                  className="btn btn-outline-white me-3"
                  data-bs-dismiss="modal"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleDelete}
                >
                  Yes, Delete
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>





      {/* Bulk Upload Modal */}
      <div className="modal fade" id="bulk_upload_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg rounded-4">
            <div className="modal-header border-bottom-0 pb-0">
              <h5 className="modal-title fw-bold">
                <i className="isax isax-import me-2"></i>Bulk Upload Products
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                onClick={() => {
                  setBulkFile(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                  cleanupModalBackdrop();
                }}
              ></button>
            </div>
            <div className="modal-body p-4">
              <p className="text-muted small mb-3">
                Upload a CSV or Excel file (.csv, .xlsx, .xls) to add multiple products at once.
              </p>

              <div className="alert alert-light border mb-3">
                <div className="d-flex align-items-start">
                  <i className="isax isax-info-circle text-primary me-2 mt-1"></i>
                  <div className="small">
                    <strong className="d-block mb-1">Required fields:</strong>
                    <span className="text-muted">Product Name, Category Name</span>
                    <br />
                    <strong className="d-block mb-1 mt-2">Optional fields:</strong>
                    <span className="text-muted">Product Code, Brand Name, Stock, Price, Discount, Description</span>
                    <br />
                    <strong className="d-block mb-1 mt-2">Note:</strong>
                    <span className="text-muted">If category doesn't exist, it will be created automatically (case insensitive)</span>
                  </div>
                </div>
              </div>

              <div
                className={`d-flex flex-column align-items-center justify-content-center p-4 border-2 rounded-3 ${dragActive ? "bg-light border-primary" : "bg-white border-secondary"}`}
                style={{ borderStyle: "dashed", transition: "all 0.2s", cursor: "pointer", minHeight: "200px", borderColor: dragActive ? "var(--bs-primary)" : "#e5e7eb" }}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={(e) => {
                  if (!bulkFile &&
                    e.target.tagName !== 'BUTTON' &&
                    e.target.tagName !== 'LABEL' &&
                    e.target.tagName !== 'INPUT' &&
                    !e.target.closest('button') &&
                    !e.target.closest('label') &&
                    !e.target.closest('input')) {
                    e.preventDefault();
                    e.stopPropagation();
                    triggerFileInput();
                  }
                }}
              >
                {!bulkFile ? (
                  <>
                    <div className="mb-3 text-primary opacity-75">
                      <i className="isax isax-document-upload" style={{ fontSize: "48px" }}></i>
                    </div>
                    <h6 className="fw-bold mb-1">Drag & Drop file here</h6>
                    <p className="text-muted small mb-3">or click to browse</p>
                    <button
                      type="button"
                      className="btn btn-sm btn-primary px-4 rounded-pill"
                      style={{ cursor: "pointer" }}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        triggerFileInput();
                      }}
                    >
                      Browse Files
                    </button>
                    <input
                      type="file"
                      id="bulk_file_input"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept=".csv,.xlsx,.xls"
                      className="d-none"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    />
                    <p className="text-muted small mt-3 mb-0">
                      Supported formats: CSV, Excel (.xlsx, .xls)
                    </p>
                  </>
                ) : (
                  <div className="text-center w-100">
                    <div className="mb-3">
                      <i className="isax isax-document-text text-success" style={{ fontSize: "48px" }}></i>
                    </div>
                    <h6 className="fw-bold text-dark mb-1">{bulkFile.name}</h6>
                    <p className="text-muted small mb-3">{(bulkFile.size / 1024).toFixed(2)} KB</p>
                    <button
                      className="btn btn-sm btn-outline-danger rounded-pill px-3"
                      onClick={(e) => {
                        e.stopPropagation();
                        setBulkFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = "";
                        }
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {bulkFile && (
                <div className="mt-4">
                  <button
                    className="btn btn-primary w-100 py-2 rounded-3 fw-bold"
                    onClick={handleBulkSubmit}
                    disabled={uploading}
                  >
                    {uploading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <i className="isax isax-import me-2"></i>Upload File
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Upload Success Modal */}
      <div className="modal fade" id="bulk_upload_success_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg rounded-4">
            <div className="modal-header border-bottom-0">
              <h5 className="modal-title fw-bold">Upload Successful!</h5>
              <button type="button" className="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div className="modal-body text-center p-5">
              <div className="mb-4">
                <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success bg-opacity-10" style={{ width: "80px", height: "80px" }}>
                  <i className="isax isax-tick-circle text-success" style={{ fontSize: "48px" }}></i>
                </div>
              </div>
              <h4 className="fw-bold mb-2">Upload Successful!</h4>
              <p className="text-muted mb-4">
                All <strong className="text-success">{uploadResults?.success.length || 0}</strong> product(s) have been successfully uploaded.
              </p>
              <button
                type="button"
                className="btn btn-primary px-4 rounded-pill fw-bold"
                data-bs-dismiss="modal"
                onClick={() => {
                  setUploadResults(null);
                  fetchProducts();
                  cleanupModalBackdrop();
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bulk Upload Error Modal */}
      <div className="modal fade" id="bulk_upload_error_modal" tabIndex="-1" aria-hidden="true">
        <div className="modal-dialog modal-dialog-centered modal-lg">
          <div className="modal-content border-0 shadow-lg rounded-4">
            <div className="modal-header border-bottom-0 pb-0">
              <h5 className="modal-title fw-bold">
                <i className="isax isax-danger text-warning me-2"></i>
                Upload Results
              </h5>
              <button
                type="button"
                className="btn-close"
                data-bs-dismiss="modal"
                aria-label="Close"
                onClick={() => {
                  setUploadResults(null);
                  cleanupModalBackdrop();
                }}
              ></button>
            </div>
            <div className="modal-body p-4">
              {uploadResults && (
                <>
                  {uploadResults.success.length > 0 && (
                    <div className="alert alert-success border-0 shadow-sm mb-3">
                      <div className="d-flex align-items-center">
                        <i className="isax isax-tick-circle me-2 fs-5"></i>
                        <strong>
                          {uploadResults.success.length} product(s) uploaded successfully
                        </strong>
                      </div>
                    </div>
                  )}

                  {uploadResults.failed.length > 0 && (
                    <>
                      <div className="alert alert-warning border-0 shadow-sm mb-3">
                        <div className="d-flex align-items-center">
                          <i className="isax isax-danger me-2 fs-5"></i>
                          <strong>
                            {uploadResults.failed.length} product(s) failed to upload
                          </strong>
                        </div>
                      </div>

                      <div className="card border-0 shadow-sm">
                        <div className="card-header bg-light border-0">
                          <h6 className="mb-0 fw-bold">Failed Records</h6>
                        </div>
                        <div className="card-body p-0">
                          <div className="table-responsive" style={{ maxHeight: "400px", overflowY: "auto" }}>
                            <table className="table table-sm table-hover mb-0">
                              <thead className="table-light sticky-top">
                                <tr>
                                  <th className="fw-bold" style={{ width: "60px" }}>Row</th>
                                  <th className="fw-bold">Product Name</th>
                                  <th className="fw-bold">Category</th>
                                  <th className="fw-bold">Error Reason</th>
                                </tr>
                              </thead>
                              <tbody>
                                {uploadResults.failed.map((item, index) => (
                                  <tr key={index}>
                                    <td className="text-muted">{item.row}</td>
                                    <td>{item.product_name}</td>
                                    <td className="text-muted">{item.category_name}</td>
                                    <td>
                                      <span className="badge bg-danger bg-opacity-10 text-danger small">
                                        {item.reason}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
            <div className="modal-footer border-top-0 pt-0">
              <button
                type="button"
                className="btn btn-primary px-4 rounded-pill fw-bold"
                data-bs-dismiss="modal"
                onClick={() => {
                  setUploadResults(null);
                  fetchProducts();
                  cleanupModalBackdrop();
                }}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      </div>

    </div >
  );
};

export default Product;

