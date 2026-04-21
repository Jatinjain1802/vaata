// /controllers/cart.controller.js
const Offer = require("../models/offers.model.js");
const Coupon = require("../models/coupons.model.js");
const Product = require("../models/product.model.js");
const db = require("../config/db");

// Get applicable offers for products in cart
const getApplicableOffers = async (req, res) => {
  try {
    const { product_ids, category_ids, territory } = req.query;
    
    // Get all active offers
    const allOffers = await Offer.getAll(null, null);
    const today = new Date();
    
    const applicableOffers = [];
    
    for (const offer of allOffers) {
      // Check if offer is active and within date range
      if (offer.status !== 'Active' || offer.is_deleted === 1) continue;
      
      const startDate = offer.start_date ? new Date(offer.start_date) : null;
      const endDate = offer.end_date ? new Date(offer.end_date) : null;
      
      if (startDate && startDate > today) continue;
      if (endDate && endDate < today) continue;
      
      let isApplicable = false;
      
      // Check offer type and applicability
      switch (offer.offer_type) {
        case 'product':
          if (product_ids) {
            const productIdsArray = Array.isArray(product_ids) 
              ? product_ids.map(id => parseInt(id))
              : product_ids.split(',').map(id => parseInt(id));
            
            // Get products for this offer
            const [offerProducts] = await db.query(
              'SELECT product_id FROM offer_products WHERE offer_id = ?',
              [offer.id]
            );
            
            const offerProductIds = offerProducts.map(p => p.product_id);
            isApplicable = productIdsArray.some(id => offerProductIds.includes(id));
          }
          break;
          
        case 'category':
          if (category_ids) {
            const categoryIdsArray = Array.isArray(category_ids)
              ? category_ids.map(id => parseInt(id))
              : category_ids.split(',').map(id => parseInt(id));
            
            // Get categories for this offer
            const [offerCategories] = await db.query(
              'SELECT category_id FROM offer_categories WHERE offer_id = ?',
              [offer.id]
            );
            
            const offerCategoryIds = offerCategories.map(c => c.category_id);
            isApplicable = categoryIdsArray.some(id => offerCategoryIds.includes(id));
          }
          break;
          
        case 'territory':
          if (territory) {
            const [offerTerritories] = await db.query(
              'SELECT territory FROM offer_territories WHERE offer_id = ?',
              [offer.id]
            );
            
            const territories = offerTerritories.map(t => t.territory);
            isApplicable = territories.includes(territory);
          }
          break;
          
        case 'referral':
          // Referral offers are generally applicable
          isApplicable = true;
          break;
      }
      
      if (isApplicable) {
        // Get related data
        let productIds = [];
        let categoryIds = [];
        let territories = [];
        
        if (offer.offer_type === 'product') {
          const [products] = await db.query(
            'SELECT product_id FROM offer_products WHERE offer_id = ?',
            [offer.id]
          );
          productIds = products.map(p => p.product_id);
        }
        
        if (offer.offer_type === 'category') {
          const [categories] = await db.query(
            'SELECT category_id FROM offer_categories WHERE offer_id = ?',
            [offer.id]
          );
          categoryIds = categories.map(c => c.category_id);
        }
        
        if (offer.offer_type === 'territory') {
          const [terrs] = await db.query(
            'SELECT territory FROM offer_territories WHERE offer_id = ?',
            [offer.id]
          );
          territories = terrs.map(t => t.territory);
        }
        
        applicableOffers.push({
          ...offer,
          product_ids: productIds,
          category_ids: categoryIds,
          territories: territories,
        });
      }
    }
    
    res.json(applicableOffers);
  } catch (err) {
    console.error('Error getting applicable offers:', err);
    res.status(500).json({ message: err.message });
  }
};

// Get applicable coupons
const getApplicableCoupons = async (req, res) => {
  try {
    const { product_ids, category_ids, subtotal, territory } = req.query;
    
    // Get all active coupons
    const allCoupons = await Coupon.getAll(null, null);
    const today = new Date();
    
    const applicableCoupons = [];
    
    for (const coupon of allCoupons) {
      // Check if coupon is active
      if (coupon.status !== 'ACTIVE' || !coupon.is_active) continue;
      
      // Check date validity (skip if never expire)
      if (!coupon.is_never_expire) {
        const startDate = coupon.start_date ? new Date(coupon.start_date) : null;
        const endDate = coupon.end_date ? new Date(coupon.end_date) : null;
        
        if (startDate && startDate > today) continue;
        if (endDate && endDate < today) continue;
      }
      
      // Check minimum order value
      const minOrderValue = parseFloat(coupon.min_order_value) || 0;
      const cartSubtotal = parseFloat(subtotal) || 0;
      
      if (cartSubtotal < minOrderValue) continue;
      
      // Check territory if specified
      if (coupon.territory && territory && coupon.territory !== territory) {
        continue;
      }
      
      // Get coupon products and categories
      const [couponProducts] = await db.query(
        'SELECT product_id FROM coupon_products WHERE coupon_id = ?',
        [coupon.id]
      );
      const [couponCategories] = await db.query(
        'SELECT category_id FROM coupon_categories WHERE coupon_id = ?',
        [coupon.id]
      );
      
      const couponProductIds = couponProducts.map(p => p.product_id);
      const couponCategoryIds = couponCategories.map(c => c.category_id);
      
      // If coupon has no restrictions, it's applicable
      let isApplicable = couponProductIds.length === 0 && couponCategoryIds.length === 0;
      
      // Check product match
      if (!isApplicable && product_ids) {
        const productIdsArray = Array.isArray(product_ids)
          ? product_ids.map(id => parseInt(id))
          : product_ids.split(',').map(id => parseInt(id));
        
        if (couponProductIds.length > 0) {
          isApplicable = productIdsArray.some(id => couponProductIds.includes(id));
        }
      }
      
      // Check category match
      if (!isApplicable && category_ids) {
        const categoryIdsArray = Array.isArray(category_ids)
          ? category_ids.map(id => parseInt(id))
          : category_ids.split(',').map(id => parseInt(id));
        
        if (couponCategoryIds.length > 0) {
          isApplicable = categoryIdsArray.some(id => couponCategoryIds.includes(id));
        }
      }
      
      if (isApplicable) {
        applicableCoupons.push({
          ...coupon,
          product_ids: couponProductIds,
          category_ids: couponCategoryIds,
        });
      }
    }
    
    res.json(applicableCoupons);
  } catch (err) {
    console.error('Error getting applicable coupons:', err);
    res.status(500).json({ message: err.message });
  }
};

// Calculate cart total with offers and coupons
const calculateCartTotal = async (req, res) => {
  try {
    const { cart_items, offer_id, coupon_code } = req.body;
    
    if (!cart_items || !Array.isArray(cart_items) || cart_items.length === 0) {
      return res.status(400).json({ message: 'Cart items are required' });
    }
    
    // Calculate subtotal
    let subtotal = 0;
    const cartItemsWithDetails = [];
    
    for (const item of cart_items) {
      const productId = item.product_id;
      const quantity = parseInt(item.quantity) || 1;
      
      // Get product details
      const [products] = await db.query(
        'SELECT * FROM products WHERE id = ?',
        [productId]
      );
      
      if (products.length === 0) {
        continue; // Skip invalid products
      }
      
      const product = products[0];
      const unitPrice = parseFloat(product.selling_price) || 0;
      const itemTotal = unitPrice * quantity;
      
      subtotal += itemTotal;
      
      cartItemsWithDetails.push({
        product_id: productId,
        product_name: product.product_name,
        product_code: product.product_code,
        quantity: quantity,
        unit_price: unitPrice,
        item_total: itemTotal,
        category_id: product.category_id,
      });
    }
    
    let offerDiscount = 0;
    let couponDiscount = 0;
    let appliedOffer = null;
    let appliedCoupon = null;
    
    // Apply offer if provided
    if (offer_id) {
      const offer = await Offer.getById(offer_id);
      
      if (offer && offer.status === 'Active' && offer.is_deleted === 0) {
        const today = new Date();
        const startDate = offer.start_date ? new Date(offer.start_date) : null;
        const endDate = offer.end_date ? new Date(offer.end_date) : null;
        
        if ((!startDate || startDate <= today) && (!endDate || endDate >= today)) {
          appliedOffer = offer;
          
          // Calculate discount based on offer type
          if (offer.discount_type === 'percentage') {
            const discountPercent = parseFloat(offer.discount_value) || 0;
            offerDiscount = (subtotal * discountPercent) / 100;
          } else if (offer.discount_type === 'fixed') {
            offerDiscount = parseFloat(offer.discount_value) || 0;
            // Ensure discount doesn't exceed subtotal
            if (offerDiscount > subtotal) {
              offerDiscount = subtotal;
            }
          }
        }
      }
    }
    
    // Apply coupon if provided
    if (coupon_code) {
      const coupon = await Coupon.getByCode(coupon_code);
      
      if (coupon && coupon.status === 'ACTIVE' && coupon.is_active) {
        const today = new Date();
        
        // Check date validity
        let isValidDate = true;
        if (!coupon.is_never_expire) {
          const startDate = coupon.start_date ? new Date(coupon.start_date) : null;
          const endDate = coupon.end_date ? new Date(coupon.end_date) : null;
          
          if (startDate && startDate > today) isValidDate = false;
          if (endDate && endDate < today) isValidDate = false;
        }
        
        if (isValidDate) {
          const minOrderValue = parseFloat(coupon.min_order_value) || 0;
          const subtotalAfterOffer = subtotal - offerDiscount;
          
          if (subtotalAfterOffer >= minOrderValue) {
            appliedCoupon = coupon;
            
            // Calculate discount
            if (coupon.discount_type === 'PERCENTAGE') {
              const discountPercent = parseFloat(coupon.discount_value) || 0;
              couponDiscount = (subtotalAfterOffer * discountPercent) / 100;
            } else if (coupon.discount_type === 'FLAT') {
              couponDiscount = parseFloat(coupon.discount_value) || 0;
              // Ensure discount doesn't exceed subtotal after offer
              if (couponDiscount > subtotalAfterOffer) {
                couponDiscount = subtotalAfterOffer;
              }
            }
          }
        }
      }
    }
    
    const totalDiscount = offerDiscount + couponDiscount;
    const finalTotal = subtotal - totalDiscount;
    
    res.json({
      cart_items: cartItemsWithDetails,
      subtotal: subtotal.toFixed(2),
      offer_discount: offerDiscount.toFixed(2),
      coupon_discount: couponDiscount.toFixed(2),
      total_discount: totalDiscount.toFixed(2),
      final_total: Math.max(0, finalTotal).toFixed(2),
      applied_offer: appliedOffer,
      applied_coupon: appliedCoupon,
    });
  } catch (err) {
    console.error('Error calculating cart total:', err);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getApplicableOffers,
  getApplicableCoupons,
  calculateCartTotal,
};

