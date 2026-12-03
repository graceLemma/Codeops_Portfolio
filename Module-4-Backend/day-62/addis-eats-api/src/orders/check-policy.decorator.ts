import { SetMetadata } from '@nestjs/common';

export const ORDER_POLICY_KEY = 'orderPolicy';
export type OrderPolicyAction = 'read' | 'cancel' | 'updateStatus';
export const CheckPolicy = (action: OrderPolicyAction) =>
  SetMetadata(ORDER_POLICY_KEY, action);
