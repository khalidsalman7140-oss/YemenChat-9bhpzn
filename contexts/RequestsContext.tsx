// YemenChat - Service Requests Context
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getSupabaseClient } from '@/template';
import { useAuth } from '@/template';

export interface ServiceRequest {
  id: string;
  request_code: string;
  name: string;
  phone: string;
  service_type: string;
  description: string;
  user_data?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  admin_notes?: string;
  created_at: string;
  updated_at: string;
  user_id?: string;
}

interface RequestsContextType {
  requests: ServiceRequest[];
  allRequests: ServiceRequest[];
  loading: boolean;
  submitting: boolean;
  submitRequest: (data: {
    name: string;
    phone: string;
    serviceType: string;
    description: string;
    userData?: string;
  }) => Promise<{ success: boolean; requestCode: string }>;
  refreshRequests: () => Promise<void>;
  updateRequestStatus: (id: string, status: ServiceRequest['status'], notes?: string) => Promise<void>;
  getStats: () => { total: number; pending: number; inProgress: number; completed: number };
}

const RequestsContext = createContext<RequestsContextType | undefined>(undefined);

export function RequestsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [allRequests, setAllRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isAdmin = user?.email === 'khalidsalman7140@gmail.com';

  const refreshRequests = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const client = getSupabaseClient();
      const { data, error } = await client
        .from('service_requests')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        if (isAdmin) {
          setAllRequests(data);
          setRequests(data.filter((r: ServiceRequest) => r.user_id === user.id));
        } else {
          setRequests(data);
          setAllRequests([]);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) refreshRequests();
    else {
      setRequests([]);
      setAllRequests([]);
    }
  }, [user]);

  const submitRequest = async (data: {
    name: string;
    phone: string;
    serviceType: string;
    description: string;
    userData?: string;
  }): Promise<{ success: boolean; requestCode: string }> => {
    setSubmitting(true);
    const code = `YC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    try {
      const client = getSupabaseClient();
      const insertData: any = {
        request_code: code,
        name: data.name,
        phone: data.phone,
        service_type: data.serviceType,
        description: data.description,
        user_data: data.userData || null,
        status: 'pending',
      };
      if (user) insertData.user_id = user.id;

      const { error } = await client.from('service_requests').insert(insertData);
      if (error) throw error;

      await refreshRequests();
      return { success: true, requestCode: code };
    } catch (e) {
      console.error('submitRequest error:', e);
      return { success: false, requestCode: code };
    } finally {
      setSubmitting(false);
    }
  };

  const updateRequestStatus = async (
    id: string,
    status: ServiceRequest['status'],
    notes?: string
  ) => {
    const client = getSupabaseClient();
    const updateData: any = { status };
    if (notes !== undefined) updateData.admin_notes = notes;
    await client.from('service_requests').update(updateData).eq('id', id);
    await refreshRequests();
  };

  const getStats = () => {
    const list = isAdmin ? allRequests : requests;
    return {
      total: list.length,
      pending: list.filter((r) => r.status === 'pending').length,
      inProgress: list.filter((r) => r.status === 'in_progress').length,
      completed: list.filter((r) => r.status === 'completed').length,
    };
  };

  return (
    <RequestsContext.Provider
      value={{ requests, allRequests, loading, submitting, submitRequest, refreshRequests, updateRequestStatus, getStats }}
    >
      {children}
    </RequestsContext.Provider>
  );
}

export function useRequests() {
  const ctx = useContext(RequestsContext);
  if (!ctx) throw new Error('useRequests must be used within RequestsProvider');
  return ctx;
}
