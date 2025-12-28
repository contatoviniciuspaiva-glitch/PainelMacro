
import { useState, useEffect } from 'react';
import { fetchIndicatorData } from '../services/api';

export interface DataPoint {
    date: string;
    value: number;
}

export function useMacroData(selectedCode: number, selectedView: string) {
  const [data, setData] = useState<DataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedCode) return;

    let isMounted = true;
    setLoading(true);
    setError(null);

    fetchIndicatorData(selectedCode, selectedView)
      .then(result => {
        if (isMounted) {
          // Garante que o resultado seja tratado como DataPoint[]
          setData(result as DataPoint[]);
          setLoading(false);
        }
      })
      .catch(err => {
        if (isMounted) {
          console.error(err);
          setError(err.message || "Erro desconhecido");
          setLoading(false);
        }
      });

    return () => { isMounted = false; };
  }, [selectedCode, selectedView]);

  return { data, loading, error };
}
