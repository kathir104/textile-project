import mongoose, { Document, Schema } from 'mongoose';

export type NotificationType = 
  | 'product_edited' 
  | 'order_received' 
  | 'low_stock' 
  | 'system'
  | 'company_verified'
  | 'company_rejected'
  | 'order_approved'
  | 'order_rejected'
  | 'order_sent_to_accountant';

export interface INotification extends Document {
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  userId: mongoose.Types.ObjectId;
  relatedProductId?: mongoose.Types.ObjectId;
  relatedOrderId?: mongoose.Types.ObjectId;
  relatedCompanyId?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['product_edited', 'order_received', 'low_stock', 'system', 'company_verified', 'company_rejected', 'order_approved', 'order_rejected', 'order_sent_to_accountant'],
      default: 'system',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    relatedProductId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
    },
    relatedOrderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
    },
    relatedCompanyId: {
      type: Schema.Types.ObjectId,
      ref: 'Company',
    },
  },
  {
    timestamps: true,
  }
);

// Index for querying user notifications
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, isRead: 1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);

