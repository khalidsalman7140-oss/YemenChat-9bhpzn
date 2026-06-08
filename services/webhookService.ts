// YemenChat - Webhook Service Layer
// Replit Integration Bridge | "كلمة الفاتح" Protected
// Powered by OnSpace.AI

import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '@/constants/config';

// ============================================================
// DATA TYPES - JSON Lightweight Structures
// ============================================================
export interface ServiceRequest {
  id: string;
  timestamp: string;
  name: string;
  phone: string;
  serviceType: string;
  description: string;
  userData?: string;  // بيانات أو رموز المستخدم الحساسة
  status: 'pending' | 'sent' | 'failed';
}

export interface WebhookPayload {
  source: 'yemenchat-onspace-site';
  version: '1.0';
  timestamp: string;
  data: ServiceRequest;
}

// ============================================================
// LOCAL ARCHIVE - Stores data locally first (Yemen internet resilience)
// ============================================================
const STORAGE_KEY = 'yemenchat_requests';

export async function saveRequestLocally(request: ServiceRequest): Promise<void> {
  try {
    const existing = await AsyncStorage.getItem(STORAGE_KEY);
    const requests: ServiceRequest[] = existing ? JSON.parse(existing) : [];
    requests.unshift(request);
    // Keep last 500 requests
    const trimmed = requests.slice(0, 500);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Local save error:', error);
  }
}

export async function getLocalRequests(): Promise<ServiceRequest[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export async function updateRequestStatus(
  id: string,
  status: ServiceRequest['status']
): Promise<void> {
  try {
    const requests = await getLocalRequests();
    const updated = requests.map((r) => (r.id === id ? { ...r, status } : r));
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Update status error:', error);
  }
}

// ============================================================
// WEBHOOK BRIDGE - Send to Replit Backend
// جسر الربط مع قاعدة بيانات يمن شات في Replit
// ============================================================
export async function sendToReplitWebhook(
  request: ServiceRequest
): Promise<{ success: boolean; message: string }> {
  const payload: WebhookPayload = {
    source: 'yemenchat-onspace-site',
    version: '1.0',
    timestamp: new Date().toISOString(),
    data: request,
  };

  for (let attempt = 1; attempt <= API_CONFIG.RETRY_ATTEMPTS; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(
        () => controller.abort(),
        API_CONFIG.TIMEOUT_MS
      );

      const response = await fetch(
        `${API_CONFIG.REPLIT_BASE_URL}${API_CONFIG.ENDPOINTS.submitRequest}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            [API_CONFIG.SECRET_KEY_HEADER]: API_CONFIG.SECRET_KEY_PLACEHOLDER,
            'X-Source': 'yemenchat-onspace',
          },
          body: JSON.stringify(payload),
          signal: controller.signal,
        }
      );

      clearTimeout(timeoutId);

      if (response.ok) {
        await updateRequestStatus(request.id, 'sent');
        return { success: true, message: 'تم إرسال الطلب بنجاح' };
      }
    } catch (error) {
      if (attempt === API_CONFIG.RETRY_ATTEMPTS) {
        await updateRequestStatus(request.id, 'failed');
        // Data is safe locally - will retry on next submit
        return {
          success: false,
          message: 'تم حفظ طلبك محلياً وسيُرسل فور توفر الاتصال',
        };
      }
      // Wait before retry (exponential backoff)
      await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    }
  }

  return { success: false, message: 'فشل الاتصال - تم الحفظ محلياً' };
}

// ============================================================
// MAIN SUBMIT FUNCTION - Save locally FIRST, then send
// ============================================================
export async function submitServiceRequest(data: {
  name: string;
  phone: string;
  serviceType: string;
  description: string;
  userData?: string;
}): Promise<{ success: boolean; message: string; requestId: string }> {
  const request: ServiceRequest = {
    id: `YC-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
    timestamp: new Date().toISOString(),
    status: 'pending',
    ...data,
  };

  // Step 1: Save locally immediately (works offline)
  await saveRequestLocally(request);

  // Step 2: Attempt to send to Replit backend
  const result = await sendToReplitWebhook(request);

  return {
    ...result,
    requestId: request.id,
  };
}

// Retry all failed/pending requests
export async function retryPendingRequests(): Promise<void> {
  const requests = await getLocalRequests();
  const pending = requests.filter(
    (r) => r.status === 'pending' || r.status === 'failed'
  );

  for (const request of pending) {
    await sendToReplitWebhook(request);
    // Small delay to not overwhelm Yemen's internet
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
}
