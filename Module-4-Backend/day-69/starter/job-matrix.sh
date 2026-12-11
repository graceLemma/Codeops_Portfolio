#!/usr/bin/env bash
set -eu

printf '%s\n' \
  'Day 68 acceptance matrix (run against local Redis and the development app)' \
  '1. Blocking route: /debug/block?ms=3000 -> lag monitor logs a spike.' \
  '2. CSV worker thread: same input/CPU workload -> lag remains near baseline.' \
  '3. Broken mailer -> five attempts, exponential backoff, then a failed-job log.' \
  '4. Stop worker during backoff; restart -> queued job resumes and is not lost.' \
  '5. Replay a notification -> one email and one durable idempotency mark.' \
  '6. Order confirmation + support triage -> deterministic job IDs; producers only enqueue.' \
  '7. Weekly sweep -> configured time zone/date ID; schedule enqueues, processor sweeps.' \
  '8. Successful and exhausted jobs -> structured completed/failed logs with attempt details.'
