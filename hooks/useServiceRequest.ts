// YemenChat - Service Request Hook
import { useState } from 'react';
import {
  submitServiceRequest,
  getLocalRequests,
  ServiceRequest,
} from '@/services/webhookService';

interface FormData {
  name: string;
  phone: string;
  serviceType: string;
  description: string;
  userData: string;
}

interface SubmitResult {
  success: boolean;
  message: string;
  requestId: string;
}

export function useServiceRequest() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [localRequests, setLocalRequests] = useState<ServiceRequest[]>([]);

  const submit = async (data: FormData): Promise<SubmitResult> => {
    setLoading(true);
    setResult(null);
    try {
      const res = await submitServiceRequest(data);
      setResult(res);
      return res;
    } finally {
      setLoading(false);
    }
  };

  const loadLocalRequests = async () => {
    const requests = await getLocalRequests();
    setLocalRequests(requests);
  };

  const reset = () => {
    setResult(null);
  };

  return {
    submit,
    loading,
    result,
    reset,
    localRequests,
    loadLocalRequests,
  };
}
