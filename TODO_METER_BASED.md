# Meter-Based Ordering Implementation Plan

## Overview
Implement meter-based ordering for textile fabrics (Cotton Cloth, Gadda Cloth, Fabric Rolls) alongside existing piece-based products.

---

## Phase 1: Backend Updates

### 1.1 Update Product Schema
- File: `backend/src/schemas/product.ts`
- Add `sellingType: z.enum(['piece', 'meter'])` to createProductSchema
- Default to 'piece'

### 1.2 Update Product Model
- File: `backend/src/models/Product.ts`
- Add `sellingType: 'piece' | 'meter'` field
- Add index for efficient queries

### 1.3 Update Cart Schema
- File: `backend/src/models/Cart.ts`
- Add fields: `meters`, `pricePerMeter`, `totalPrice` (optional, for meter products)

### 1.4 Update Order Schema
- File: `backend/src/models/Order.ts`
- Add meter fields to IOrderItem interface

### 1.5 Update Cart Controller
- File: `backend/src/controllers/cartController.ts`
- Handle meter-based add to cart
- Validate meter stock

---

## Phase 2: Frontend Updates

### 2.1 Update Product Types
- File: `textile/src/pages/Products.tsx`
- Add `sellingType?: 'piece' | 'meter'` to Product interface

### 2.2 Update Admin Products Page
- File: `textile/src/pages/dashboard/AdminProducts.tsx`
- Add selling type selector (Piece/Meter) in product form
- Update PRODUCT_TYPES array with selling type option
- Add stock field for meters (meters in stock vs pieces)

### 2.3 Update Manager Products Page
- File: `textile/src/pages/dashboard/ManagerProducts.tsx`
- Mirror AdminProducts changes

### 2.4 Update Product Detail Page
- File: `textile/src/pages/ProductDetail.tsx`
- Add meter input UI when `sellingType === 'meter'`
- Show price per meter and calculate total
- Replace quantity with meters for meter products

### 2.5 Update Cart Context
- File: `textile/src/context/CartContext.tsx`
- Add meter fields to CartItem interface
- Update addToCart to support meters

### 2.6 Update User Cart Page
- File: `textile/src/pages/dashboard/UserCart.tsx`
- Display meters for meter-based products
- Show price per meter

### 2.7 Update Checkout Page
- File: `textile/src/pages/Checkout.tsx`
- Handle meter products in order creation

### 2.8 Update Store Page with Category Filters
- File: `textile/src/pages/Products.tsx`
- Add category-based filtering (?category=lungi)
- Show all products at /store or /products

---

## Phase 3: Real-Time Updates Verification

### 3.1 Verify React Query Invalidation
- Ensure product list refetches on admin/manager product updates
- Cart context should invalidate on changes

---

## Phase 4: Mobile Optimization

### 4.1 Responsive Design Check
- Ensure meter input works on mobile
- Verify cart and checkout on mobile
- Test touch interactions

---

## Implementation Order

1. ✅ Created TODO plan
2. [ ] Backend: Update Product Schema
3. [ ] Backend: Update Product Model
4. [ ] Backend: Update Cart Model
5. [ ] Backend: Update Order Model
6. [ ] Backend: Update Cart Controller
7. [ ] Frontend: Update Product Types
8. [ ] Frontend: Update Admin Products
9. [ ] Frontend: Update Manager Products
10. [ ] Frontend: Update Product Detail
11. [ ] Frontend: Update Cart Context
12. [ ] Frontend: Update User Cart
13. [ ] Frontend: Update Checkout
14. [ ] Frontend: Update Store Page
15. [ ] Testing & Verification

---

## Notes

- Piece products (Lungi): Sold by quantity (pieces)
- Meter products (Cotton Cloth, Gadda Cloth, Fabric Rolls): Sold by meters
- Price calculation: totalPrice = meters × pricePerMeter
- Stock management: Track meters in stock for meter products

