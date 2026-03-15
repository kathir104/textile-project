# Inventory Management System Implementation

## Backend Changes
- [x] 1. Add `stockThreshold` field to Product model
- [x] 2. Add `stockThreshold` to Product schema validation
- [x] 3. Update Product controller - update `getLowStock` to use threshold
- [x] 4. Add low stock notification function
- [x] 5. Update Order controller - deduct stock on approve, restore on cancel
- [x] 6. Add API route for updating stock/threshold (admin/manager only)

## Frontend Changes
- [x] 1. Create Inventory page (`textile/src/pages/dashboard/Inventory.tsx`)
- [x] 2. Update DashboardLayout - add Inventory nav for admin/manager
- [x] 3. Update App.tsx - add Inventory route
- [x] 4. Update AdminProducts - add threshold field in form

## Implementation Status
All tasks completed!

## Summary of Changes:

### Backend:
1. **Product Model** (`backend/src/models/Product.ts`): Added `stockThreshold` field
2. **Product Schema** (`backend/src/schemas/product.ts`): Added validation for `stockThreshold`
3. **Product Controller** (`backend/src/controllers/productController.ts`): Updated `getLowStock` to use the threshold field
4. **Notification Controller** (`backend/src/controllers/notificationController.ts`): Added `createLowStockNotification` function
5. **Order Controller** (`backend/src/controllers/orderController.ts`): Added logic to deduct stock on order approval and restore stock on cancellation

### Frontend:
1. **Dashboard Layout** (`textile/src/components/dashboard/DashboardLayout.tsx`): Added Inventory nav item for admin and manager
2. **App.tsx** (`textile/src/App.tsx`): Added routes for `/admin/inventory` and `/manager/inventory`
3. **Inventory Page** (`textile/src/pages/dashboard/Inventory.tsx`): Created new inventory management page with:
   - Product name, current stock (meters), threshold level
   - Low stock warning indicator
   - Admin/manager can update stock and threshold
4. **AdminProducts** (`textile/src/pages/dashboard/AdminProducts.tsx`): Added stockThreshold field in product form

