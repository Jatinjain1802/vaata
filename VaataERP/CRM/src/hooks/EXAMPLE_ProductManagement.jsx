
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import usePermission from '../../hooks/usePermission';
import { showSuccessToast, showErrorToast } from '../../utils/customToast';

const ProductManagementExample = () => {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const { canCreate, canRead, canUpdate, canDelete } = usePermission('products');

    // Fetch products
    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const response = await axios.get('http://localhost:7000/api/products', { withCredentials: true });
            setProducts(response.data || []);
        } catch (error) {
            console.error('Error fetching products:', error);
            showErrorToast('Failed to fetch products');
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        if (!canCreate) {
            showErrorToast('You do not have permission to create products');
            return;
        }
    };

    const handleEdit = (product) => {
        if (!canUpdate) {
            showErrorToast('You do not have permission to edit products');
            return;
        }
        setSelectedProduct(product);
    };

    const handleDelete = async (productId) => {
        if (!canDelete) {
            showErrorToast('You do not have permission to delete products');
            return;
        }

        try {
            await axios.delete(`http://localhost:7000/api/products/${productId}`, { withCredentials: true });
            setProducts(products.filter(p => p.id !== productId));
            showSuccessToast('Product deleted successfully');
        } catch (error) {
            console.error('Error deleting product:', error);
            showErrorToast('Failed to delete product');
        }
    };

    return (
        <div className="page-wrapper">
            <div className="content content-two">
                <div className="card">
                    <div className="card-header d-flex align-items-center justify-content-between">
                        <h5 className="mb-0">
                            <i className="isax isax-box me-2"></i>
                            All Products
                        </h5>
                    </div>

                    <div className="card-body">
                        <div className="mb-3 d-flex justify-content-between align-items-center">
                            {/* Search input */}
                            <div className="position-relative">
                                <input
                                    type="text"
                                    className="form-control ps-5"
                                    placeholder="Search products..."
                                />
                                <i className="isax isax-search-normal position-absolute top-50 start-0 translate-middle-y ms-3"></i>
                            </div>

                            {/* ✅ Step 3: Disable buttons using permission flags */}
                            <div className="d-flex gap-2">
                                <button
                                    className="btn btn-primary d-flex align-items-center"
                                    onClick={handleAdd}
                                    disabled={!canCreate}
                                    data-bs-toggle={canCreate ? "modal" : undefined}
                                    data-bs-target={canCreate ? "#add_product_modal" : undefined}
                                >
                                    <i className="isax isax-add-circle5 me-1"></i>
                                    Add Product
                                </button>
                            </div>
                        </div>

                        {/* Table */}
                        <div className="table-responsive">
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>S.No</th>
                                        <th>Product Name</th>
                                        <th>Category</th>
                                        <th>Price</th>
                                        <th>Stock</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan="6" className="text-center">
                                                <div className="spinner-border text-primary" role="status">
                                                    <span className="visually-hidden">Loading...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : products.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="text-center text-muted">
                                                No products found
                                            </td>
                                        </tr>
                                    ) : (
                                        products.map((product, index) => (
                                            <tr key={product.id}>
                                                <td>{index + 1}</td>
                                                <td>{product.name}</td>
                                                <td>{product.category}</td>
                                                <td>${product.price}</td>
                                                <td>{product.stock}</td>
                                                <td>
                                                    <div className="d-flex action-item">
                                                        {/* ✅ View button - always visible (no permission check) */}
                                                        <button
                                                            className="dropdown-item d-flex align-items-center me-2"
                                                            onClick={() => console.log('View', product)}
                                                        >
                                                            <i className="isax isax-eye"></i>
                                                        </button>

                                                        {/* ✅ Edit button - disabled based on canUpdate */}
                                                        <button
                                                            className="dropdown-item d-flex align-items-center me-2"
                                                            onClick={() => handleEdit(product)}
                                                            disabled={!canUpdate}
                                                            data-bs-toggle={canUpdate ? "modal" : undefined}
                                                            data-bs-target={canUpdate ? "#edit_product_modal" : undefined}
                                                        >
                                                            <i className="isax isax-edit"></i>
                                                        </button>

                                                        {/* ✅ Delete button - disabled based on canDelete */}
                                                        <button
                                                            className="dropdown-item d-flex align-items-center me-2"
                                                            onClick={() => setSelectedProduct(product)}
                                                            disabled={!canDelete}
                                                            data-bs-toggle={canDelete ? "modal" : undefined}
                                                            data-bs-target={canDelete ? "#delete_product_modal" : undefined}
                                                        >
                                                            <i className="isax isax-trash"></i>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            <div className="modal fade" id="delete_product_modal" tabIndex="-1">
                <div className="modal-dialog modal-dialog-centered modal-sm">
                    <div className="modal-content">
                        <div className="modal-body text-center">
                            <div className="mb-3">
                                <img src="assets/img/icons/delete.svg" alt="delete" />
                            </div>
                            <h6 className="mb-1">Delete Product</h6>
                            <p className="mb-3">
                                Are you sure you want to delete{' '}
                                <strong>{selectedProduct?.name}</strong>?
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
                                    onClick={() => handleDelete(selectedProduct?.id)}
                                    data-bs-dismiss="modal"
                                >
                                    Yes, Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProductManagementExample;
