# Day 68 — Event-loop health and durable background jobs

## Goal

Keep slow work off the HTTP event loop and make notifications recoverable when a worker stops.
Use the files in `starter/` as the exercise scaffold. They are intentionally separate from `src/`;
do not replace or remove the existing Day 67 implementation while working through this lesson.

## 1. Measure event-loop lag

- Add an event-loop lag monitor using Node's `perf_hooks.monitorEventLoopDelay()`.
- Sample and log the mean and maximum lag every ten seconds. Convert nanoseconds to milliseconds
  and reset the interval histogram after each sample.
- Use structured logs and stop the timer/monitor during application shutdown.
- Add the deliberately synchronous `GET /debug/block?ms=...` example from
  `starter/block.controller.ts`. Keep its duration bounded and make it development-only.
- Add a comparable CSV workload that runs in a `worker_threads` worker as shown in
  `starter/csv.worker.ts`. Keep the request/event loop responsive while the worker runs.
- Compare both routes with the same workload: the blocking route should create a visible lag spike;
  the worker-thread route should keep lag near the baseline. Do not use a BullMQ worker for this
  CPU-bound comparison.

## 2. Move notifications to a durable queue

Use BullMQ backed by Redis (and the matching Nest integration) for the `notifications` queue.
Configure Redis through environment variables; do not hard-code credentials. Keep the queue module,
producer, and processor responsibilities separate as outlined in `starter/queue/`.

- `OrdersService` must enqueue the Day 65 order-confirmation notification instead of sending email
  inline or relying on an in-process event listener.
- Day 67 support-message triage must also enqueue work. Return the API response without waiting for
  the AI/provider work to finish.
- Give each notification a deterministic, distinct `jobId`, for example
  `order-confirmation-<orderId>` and `support-triage-<messageId>`. BullMQ custom job IDs must not
  contain `:`.
- Set the queue defaults to **five attempts** and exponential backoff (start at one second).
  Preserve failed jobs for inspection; do not turn exhausted failures into apparent successes.
- The processor performs the email/triage work. A scheduler only enqueues maintenance work; it does
  not perform that work in its timer callback.

### Duplicate delivery and recovery

- Persist a notification idempotency mark from the worker after successful delivery, using the
  notification's stable key. The mark must survive application restarts; an in-memory `Set` is not
  sufficient.
- Check the durable mark before sending and pass the same stable key to the mail provider when it
  supports idempotency. This protects retries and duplicate jobs without marking a failed send as
  complete.
- Keep the Redis queue durable. Stop/restart the worker while a job is waiting in backoff and verify
  it resumes; do not delete the job or mark it complete on shutdown.
- Enable Nest shutdown hooks so a normal termination can stop accepting work and finish/drain the
  active job safely. Also test a forced worker stop separately; forced termination cannot run hooks.

## 3. Schedule the orphan sweep

- Add a weekly `sweep-orphans` schedule with an explicit configurable time zone.
- The scheduled callback only enqueues a `sweep-orphans` job. The queue processor performs the sweep.
- Use a date-based job ID in the configured time zone (for example
  `sweep-orphans-YYYY-MM-DD`) so repeated scheduler ticks for the same scheduled date do not create
  duplicate sweep jobs.
- Log the schedule's time zone and job ID; test the date boundary in the configured zone.

## 4. Log job outcomes

Log every completed and failed job with structured fields including `jobId`, job name/type, and
attempt count. Log a failure after each unsuccessful attempt as appropriate, and clearly identify
when the final attempt is exhausted. Do not log email addresses, message bodies, provider response
bodies, or other sensitive payloads.

## Acceptance matrix

Run the eight scenarios in `starter/job-matrix.sh` and record the observed result:

1. The blocking route produces a visible event-loop lag spike.
2. The equivalent CSV worker-thread route keeps event-loop lag near baseline.
3. A broken mailer causes five attempts with exponential backoff, then a visible failed job.
4. Stopping a worker during backoff and restarting it does not lose the queued job.
5. Replaying the same notification does not send a second email and leaves one durable idempotency
   mark.
6. Order confirmation and support triage are both queued with deterministic per-notification IDs;
   their HTTP/event producers do not perform the work.
7. The weekly sweep uses the configured time zone and date-based ID; the schedule enqueues while the
   processor performs the sweep.
8. Completed and failed jobs both produce structured logs with the job identity and attempt details.

## Local setup and safety

Install the queue and scheduler integrations when implementing the exercise:

```bash
npm install @nestjs/bullmq bullmq ioredis @nestjs/schedule
```

Use a local Redis instance and a development-only mailer that can be switched to a deliberately
failing implementation. Do not point the exercise at production Redis or a real recipient list.
Keep credentials in an ignored `.env`; add only variable names and safe defaults to `.env.example`.
Run the existing focused tests and build after integrating the exercise into `src/`.
