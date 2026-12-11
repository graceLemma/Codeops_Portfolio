import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { NOTIFICATIONS_QUEUE, type NotificationJob } from './notifications.types';

@Injectable()
export class NotificationsProducer {
  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE)
    private readonly queue: Queue<NotificationJob>,
  ) {}

  async enqueue(job: NotificationJob, jobId: string): Promise<void> {
    // TODO: Validate the stable ID for the job type, then queue it with five attempts
    // and exponential backoff starting at 1000 ms. Keep completed jobs available long
    // enough for BullMQ jobId deduplication; durable send idempotency belongs in the worker.
    await this.queue.add(job.name, job, { jobId });
  }
}
