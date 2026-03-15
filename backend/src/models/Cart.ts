
import mongoose, { Document, Schema } from 'mongoose';

export interface ICartItem extends Document {
  user: mongoose.Types.ObjectId;
  product: mongoose.Types.ObjectId;
  quantity: number;
  price: number;
  customization?: {
    material?: string;
    color?: string;
    designFileName?: string;
  };
  // Variant support
  variantColor?: string;
  variantColorCode?: string;
  variantId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const cartSchema = new Schema<ICartItem>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    customization: {
      material: String,
      color: String,
      designFileName: String,
    },
    // Variant fields
    variantColor: String,
    variantColorCode: String,
    variantId: { type: Schema.Types.ObjectId },
  },
  {
    timestamps: true,
  }
);

// prevent duplicate cart entries for same user/product/variant
cartSchema.index({ user: 1, product: 1, variantId: 1 }, { unique: true, sparse: true });
cartSchema.index({ user: 1, product: 1 }, { unique: true });

export const Cart = mongoose.model<ICartItem>('Cart', cartSchema);

