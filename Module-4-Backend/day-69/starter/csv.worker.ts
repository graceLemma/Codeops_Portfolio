import { parentPort, workerData } from 'node:worker_threads';

interface CsvWorkerInput {
  csv: string;
}

if (!parentPort) {
  throw new Error('csv.worker.ts must be started as a worker thread');
}

const { csv } = workerData as CsvWorkerInput;
const rows = csv.split(/\r?\n/).filter((row) => row.length > 0);

parentPort.postMessage({
  rowCount: rows.length,
  checksum: rows.reduce((total, row) => total + row.length, 0),
});
