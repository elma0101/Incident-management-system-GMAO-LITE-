import { useState, useEffect } from 'react';
import { WorkOrder } from '../types';
import { gmaoApi } from '../api/gmaoApi';

export function useWorkOrders() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWorkOrders = async () => {
      try {
        setLoading(true);
        const response = await gmaoApi.getWorkOrders();
        setWorkOrders(response || []);
        setError(null);
      } catch (err) {
        console.error('Error fetching work orders:', err);
        setError('Failed to fetch work orders');
        setWorkOrders([]);
      } finally {
        setLoading(false);
      }
    };

    fetchWorkOrders();
  }, []);

  return { workOrders, loading, error };
}
