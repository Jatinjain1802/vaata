import React, { createContext, useState, useContext, useCallback } from 'react';
import { Alert } from 'react-native';
import axios from 'axios';
import { API } from '../Config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CartContext = createContext();

const CART_STORAGE_KEY = '@cart_items';

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [appliedOffer, setAppliedOffer] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [cartCalculation, setCartCalculation] = useState(null);
  const [loading, setLoading] = useState(false);

  // Load cart from storage on mount
  React.useEffect(() => {
    loadCartFromStorage();
  }, []);

  // Save cart to storage whenever it changes
  React.useEffect(() => {
    saveCartToStorage();
  }, [cartItems]);

  const loadCartFromStorage = async () => {
    try {
      const storedCart = await AsyncStorage.getItem(CART_STORAGE_KEY);
      if (storedCart) {
        const parsedCart = JSON.parse(storedCart);
        setCartItems(parsedCart);
      }
    } catch (error) {
      console.error('Error loading cart from storage:', error);
    }
  };

  const saveCartToStorage = async () => {
    try {
      await AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch (error) {
      console.error('Error saving cart to storage:', error);
    }
  };

  const addToCart = useCallback((product, quantity = 1) => {
    setCartItems(prevItems => {
      const existingItemIndex = prevItems.findIndex(
        item => item.product_id === product.id || item.product_id === product.product_id
      );

      if (existingItemIndex >= 0) {
        // Update quantity if item already exists
        const updatedItems = [...prevItems];
        updatedItems[existingItemIndex].quantity += quantity;
        return updatedItems;
      } else {
        // Add new item
        return [
          ...prevItems,
          {
            product_id: product.id || product.product_id,
            product_name: product.product_name || product.name,
            product_code: product.product_code || product.sku,
            unit_price: product.selling_price || product.price,
            quantity: quantity,
            category_id: product.category_id,
            image: product.product_images || product.image,
          },
        ];
      }
    });
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCartItems(prevItems => prevItems.filter(item => item.product_id !== productId));
    // Clear applied offer/coupon when cart changes
    if (appliedOffer || appliedCoupon) {
      setAppliedOffer(null);
      setAppliedCoupon(null);
      setCartCalculation(null);
    }
  }, [appliedOffer, appliedCoupon]);

  const updateQuantity = useCallback((productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setCartItems(prevItems =>
      prevItems.map(item =>
        item.product_id === productId ? { ...item, quantity } : item
      )
    );
    // Clear applied offer/coupon when cart changes
    if (appliedOffer || appliedCoupon) {
      setAppliedOffer(null);
      setAppliedCoupon(null);
      setCartCalculation(null);
    }
  }, [removeFromCart, appliedOffer, appliedCoupon]);

  const clearCart = useCallback(() => {
    setCartItems([]);
    setAppliedOffer(null);
    setAppliedCoupon(null);
    setCartCalculation(null);
  }, []);

  const getApplicableOffers = useCallback(async () => {
    if (cartItems.length === 0) return [];

    try {
      const productIds = cartItems.map(item => item.product_id).join(',');
      const categoryIds = cartItems
        .map(item => item.category_id)
        .filter((id, index, self) => id && self.indexOf(id) === index)
        .join(',');

      const response = await axios.get(API.CART_APPLICABLE_OFFERS, {
        params: {
          product_ids: productIds,
          category_ids: categoryIds || undefined,
        },
        headers: {
          Authorization: `Bearer ${await getAuthToken()}`,
        },
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching applicable offers:', error);
      return [];
    }
  }, [cartItems]);

  const getApplicableCoupons = useCallback(async () => {
    if (cartItems.length === 0) return [];

    try {
      const productIds = cartItems.map(item => item.product_id).join(',');
      const categoryIds = cartItems
        .map(item => item.category_id)
        .filter((id, index, self) => id && self.indexOf(id) === index)
        .join(',');
      
      // Calculate subtotal
      const subtotal = cartItems.reduce(
        (sum, item) => sum + (parseFloat(item.unit_price) || 0) * (item.quantity || 1),
        0
      );

      const response = await axios.get(API.CART_APPLICABLE_COUPONS, {
        params: {
          product_ids: productIds,
          category_ids: categoryIds || undefined,
          subtotal: subtotal,
        },
        headers: {
          Authorization: `Bearer ${await getAuthToken()}`,
        },
      });

      return response.data || [];
    } catch (error) {
      console.error('Error fetching applicable coupons:', error);
      return [];
    }
  }, [cartItems]);

  const calculateCartTotal = useCallback(async (offerId = null, couponCode = null) => {
    if (cartItems.length === 0) {
      setCartCalculation(null);
      return null;
    }

    setLoading(true);
    try {
      const cartPayload = cartItems.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
      }));

      const response = await axios.post(
        API.CART_CALCULATE,
        {
          cart_items: cartPayload,
          offer_id: offerId,
          coupon_code: couponCode,
        },
        {
          headers: {
            Authorization: `Bearer ${await getAuthToken()}`,
          },
        }
      );

      setCartCalculation(response.data);
      return response.data;
    } catch (error) {
      console.error('Error calculating cart total:', error);
      Alert.alert('Error', 'Failed to calculate cart total. Please try again.');
      return null;
    } finally {
      setLoading(false);
    }
  }, [cartItems]);

  const applyOffer = useCallback(async (offer) => {
    setAppliedOffer(offer);
    setAppliedCoupon(null); // Clear coupon when applying offer
    await calculateCartTotal(offer.id, null);
  }, [calculateCartTotal]);

  const applyCoupon = useCallback(async (coupon) => {
    setAppliedCoupon(coupon);
    await calculateCartTotal(appliedOffer?.id || null, coupon.code);
  }, [calculateCartTotal, appliedOffer]);

  const removeOffer = useCallback(async () => {
    setAppliedOffer(null);
    await calculateCartTotal(null, appliedCoupon?.code || null);
  }, [calculateCartTotal, appliedCoupon]);

  const removeCoupon = useCallback(async () => {
    setAppliedCoupon(null);
    await calculateCartTotal(appliedOffer?.id || null, null);
  }, [calculateCartTotal, appliedOffer]);

  // Helper function to get auth token
  const getAuthToken = async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      return token;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  const value = {
    cartItems,
    appliedOffer,
    appliedCoupon,
    cartCalculation,
    loading,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getApplicableOffers,
    getApplicableCoupons,
    calculateCartTotal,
    applyOffer,
    applyCoupon,
    removeOffer,
    removeCoupon,
    cartItemCount: cartItems.reduce((sum, item) => sum + item.quantity, 0),
    cartSubtotal: cartItems.reduce(
      (sum, item) => sum + (parseFloat(item.unit_price) || 0) * (item.quantity || 1),
      0
    ),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

