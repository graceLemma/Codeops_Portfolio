export const NOTIFICATIONS_QUEUE = 'notifications';

export type NotificationJob =
  | { name: 'order-confirmation'; orderId: number }
  | { name: 'support-triage'; supportMessageId: string }
  | { name: 'sweep-orphans'; scheduledDate: string; timeZone: string };
