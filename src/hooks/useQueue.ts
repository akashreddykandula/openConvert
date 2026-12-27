import { useEffect, useState, useSyncExternalStore } from 'react';
import { ConversionQueue } from '../services/queue';

export function useQueue() {
  const [queue] = useState(() => new ConversionQueue());
  const jobs = useSyncExternalStore(queue.subscribe, queue.getSnapshot);
  // Stop all work and release workers when the person leaves the page.
  useEffect(() => () => queue.cancelAll(), [queue]);
  return { queue, jobs };
}
