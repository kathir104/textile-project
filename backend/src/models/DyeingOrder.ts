import mongoose, { Document, Schema } from 'mongoose';

// Interface for Dyeing Order - tracks orders sent to external dyeing company
export interface IDyeingOrder extends Document {
  productName: string;  // Material name (cotton, gada, etc.)
  meters: number;       // Total meters to be dyed
  design: string;        // Design/pattern
  color: string;        // Color to dye
  orderIds: mongoose.Types.ObjectId[];  // References to original orders
  status: 'pending' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const dyeingOrderSchema = new Schema<IDyeingOrder>(
  {
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    meters: {
      type: Number,
      required: true,
      min: 0,
    },
    design: {
      type: String,
      required: true,
      trim: true,
    },
    color: {
      type: String,
      required: true,
      trim: true,
    },
    orderIds: [{
      type: Schema.Types.ObjectId,
      ref: 'Order',
    }],
    status: {
      type: String,
      enum: ['pending', 'completed', 'cancelled'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient aggregation
dyeingOrderSchema.index({ productName: 1, design: 1, color: 1, status: 1 });

export const DyeingOrder = mongoose.model<IDyeingOrder>('DyeingOrder', dyeingOrderSchema);

