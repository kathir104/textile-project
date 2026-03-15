
import React, { createContext, useContext, useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, handleApiError } from '@/utils/apiclient';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/use-auth';

// Types
export interface CartItemCustomization {
  pattern?: string;
  fabric?: string;
  color?: string;
  size?: string;
  designFileName?: string;
}

export interface CartItem {
  _id: string;
  product: {
    _id: string;
    name: string;
    images?: string[];
    price: number;
    stock: number;
    customizable?: boolean;
    hasVariants?: boolean;
    variants?: Array<{
      _id: string;
      color: string;
      colorCode?: string;
      images: string[];
      stock: number;
      price: number;
    }>;
  };
  quantity: number;
  price: number;
  orderType?: 'retail' | 'wholesale';
  customization?: CartItemCustomization;
  variantColor?: string;
  variantColorCode?: string;
  variantId?: string;
}

export interface CartState {
  items: CartItem[];
  total: number;
  itemCount: number;
}

interface CartApiResponse {
  items: CartItem[];
  total: number;
}

interface CartContextType {
  cart: CartState;
  isLoading: boolean;
  addToCart: (productId: string, quantity: number, price: number, customizationData?: { orderType?: 'retail' | 'wholesale'; customization?: CartItemCustomization; variantId?: string; variantColor?: string; variantColorCode?: string }) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Fetch cart from API when authenticated
  const { data: apiCartData, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const res = await apiClient.get('/api/cart');
      return res.data.data as CartApiResponse;
    },
    enabled: isAuthenticated,
    staleTime: 0,
  });

  // Compute cart state - only allow cart for authenticated users
  const cart: CartState = isAuthenticated && apiCartData
    ? { ...apiCartData, itemCount: apiCartData.items.reduce((sum, item) => sum + item.quantity, 0) }
    : {
        items: [],
        total: 0,
        itemCount: 0,
      };

  // Add to cart mutation (API)
  const addToCartMutation = useMutation({
    mutationFn: async ({ productId, quantity, price, customization, variantId, variantColor, variantColorCode }: { productId: string; quantity: number; price: number; customization?: CartItemCustomization; variantId?: string; variantColor?: string; variantColorCode?: string }) => {
      const res = await apiClient.post('/api/cart/add', { productId, quantity, price, customization, variantId, variantColor, variantColorCode });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Added to cart');
    },
    onError: (err: Error) => {
      toast.error(handleApiError(err));
    },
  });

  // Remove from cart mutation (API)
  const removeFromCartMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const res = await apiClient.delete(`/api/cart/${itemId}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Removed from cart');
    },
    onError: (err: Error) => {
      toast.error(handleApiError(err));
    },
  });

  // Add to cart function - only works for authenticated users
  const addToCart = useCallback(async (productId: string, quantity: number, price: number, customizationData?: { orderType?: 'retail' | 'wholesale'; customization?: CartItemCustomization; variantId?: string; variantColor?: string; variantColorCode?: string }) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to add items to cart');
      return;
    }
    
    const { variantId, variantColor, variantColorCode, customization } = customizationData || {};
    await addToCartMutation.mutateAsync({ productId, quantity, price, customization, variantId, variantColor, variantColorCode });
  }, [isAuthenticated, addToCartMutation]);

  // Remove from cart function
  const removeFromCart = useCallback(async (itemId: string) => {
    if (!isAuthenticated) {
      return;
    }
    await removeFromCartMutation.mutateAsync(itemId);
  }, [isAuthenticated, removeFromCartMutation]);

  // Update quantity function
  const updateQuantity = useCallback(async (itemId: string, quantity: number) => {
    if (!isAuthenticated) {
      return;
    }
    // Find the item to get productId and price
    const item = cart.items.find((i) => i._id === itemId);
    if (item) {
      const delta = quantity - item.quantity;
      if (delta === 0) return;
      await addToCartMutation.mutateAsync({
        productId: item.product._id,
        quantity: delta,
        price: item.price,
      });
    }
  }, [isAuthenticated, addToCartMutation, cart.items]);

  // Clear cart function
  const clearCart = useCallback(() => {
    // Clear API cart by removing all items
    if (isAuthenticated) {
      cart.items.forEach(async (item) => {
        await removeFromCartMutation.mutateAsync(item._id);
      });
    }
  }, [isAuthenticated, cart.items, removeFromCartMutation]);

  return (
    <CartContext.Provider
      value={{
        cart,
        isLoading,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export default CartContext;

