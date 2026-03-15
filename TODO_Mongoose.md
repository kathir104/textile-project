# Fix Mongoose Duplicate Schema Index Warning

## Steps:
- [x] Step 1: Edit backend/src/models/Company.ts - remove explicit index and add unique:true to user field
- [ ] Step 2: Test server startup `cd backend && npm run dev` - confirm no duplicate {user:1} warning
- [ ] Step 3: If warning persists, investigate Cart.ts
- [ ] Done: Backend clean of index warnings
