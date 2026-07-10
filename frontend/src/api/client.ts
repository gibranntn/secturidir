export const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const API_URL = `${BASE_URL}/api`;

export async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        ...(options?.headers as Record<string, string>),
    };

    if (!(options?.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            localStorage.removeItem('token');
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
            throw new Error('Session expired. Please login again.');
        }

        const errorBody = await response.json().catch(() => ({}));
        const error = new Error(errorBody.error || `API Error: ${response.statusText}`) as Error & { details?: unknown };
        error.details = errorBody.details;
        throw error;
    }

    if (response.status === 204) {
        return {} as T;
    }

    return response.json();
}

export async function publicRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const headers: Record<string, string> = {
        ...(options?.headers as Record<string, string>),
    };

    if (!(options?.body instanceof FormData)) {
        headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const error = new Error(errorBody.error || `API Error: ${response.statusText}`) as Error & { details?: unknown };
        error.details = errorBody.details;
        throw error;
    }

    if (response.status === 204) {
        return {} as T;
    }

    return response.json();
}
