export const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';
const API_URL = `${BASE_URL}/api`;

export class ApiError extends Error {
    status: number;
    details?: unknown;

    constructor(message: string, status: number, details?: unknown) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.details = details;
    }
}

const normalizeApiErrorMessage = (status: number, body: any, fallback: string) => {
    const rawMessage = body?.error || body?.message;

    if (status === 403) {
        if (typeof rawMessage === 'string' && rawMessage.trim()) {
            return rawMessage;
        }
        return 'No tienes permiso para realizar esta acción.';
    }

    if (typeof rawMessage === 'string' && rawMessage.trim()) {
        return rawMessage;
    }

    return fallback;
};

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
        if (response.status === 401) {
            localStorage.removeItem('token');
            if (window.location.pathname !== '/login') {
                window.location.href = '/login';
            }
            throw new Error('Session expired. Please login again.');
        }

        const errorBody = await response.json().catch(() => ({}));
        const error = new ApiError(
            normalizeApiErrorMessage(response.status, errorBody, `API Error: ${response.statusText}`),
            response.status,
            errorBody.details
        );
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
        const error = new ApiError(
            normalizeApiErrorMessage(response.status, errorBody, `API Error: ${response.statusText}`),
            response.status,
            errorBody.details
        );
        throw error;
    }

    if (response.status === 204) {
        return {} as T;
    }

    return response.json();
}
