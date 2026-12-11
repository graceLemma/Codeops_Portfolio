import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import { NOTIFICATIONS_QUEUE, type NotificationJob } from './notifications.types';

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  async process(job: Job<NotificationJob>): Promise<void> {
    switch (job.data.name) {
      case 'order-confirmation':
        // TODO: Send the confirmation and write its durable idempotency mark on success.
        return;
      case 'support-triage':
        // TODO: Load the message, run triage, and persist the validated result.
        return;
      case 'sweep-orphans':
        // TODO: Perform the orphan sweep here, never in the schedule callback.
        return;
    }
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<NotificationJob>): void {
    // TODO: Log job ID, name, and attempts without logging the job payload.
    void job;
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<NotificationJob> | undefined, error: Error): void {
    // TODO: Log the safe job identity, attempt count, and error name/message.
    void job;
    void error;
  }
}
