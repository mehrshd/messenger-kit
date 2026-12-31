
export interface MessengerClientConfig {
    baseURL: string;
}

export interface RequestConfig {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    headers?: Record<string, string>;
}

export interface ApiErrorResponse {
    message?: string;
    error?: string;
    [key: string]: unknown;
}

export class MessengerApiError extends Error {
    status: number;
    data: ApiErrorResponse | null;

    constructor(
        message: string,
        status: number,
        data: ApiErrorResponse | null = null
    ) {
        super(message);
        this.name = "MessengerApiError";
        this.status = status;
        this.data = data;
    }
}

export function createClient(config: MessengerClientConfig) {
    const baseURL = config.baseURL.replace(/\/+$/, "");

    async function request<T = unknown>(
        path: string,
        options: RequestConfig = {}
    ): Promise<T> {
        const isFormData =
            typeof FormData !== "undefined" &&
            options.body instanceof FormData;

        const response = await fetch(`${baseURL}${path}`, {
            method: options.method,
            headers: {
                ...(!isFormData && {
                    "Content-Type": "application/json"
                }),
                ...options.headers
            },
            body: options.body !== undefined
                ? isFormData
                    ? options.body as FormData
                    : JSON.stringify(options.body)
                : undefined,
            credentials: "include"
        });

        if (response.status === 204) {
            return undefined as T;
        }

        const contentType = response.headers.get("content-type");

        let data: unknown = null;

        if (contentType?.includes("application/json")) {
            data = await response.json();
        } else {
            const text = await response.text();
            data = text || null;
        }

        if (!response.ok) {
            const errorData = (
                typeof data === "object" && data !== null
                    ? data
                    : null
            ) as ApiErrorResponse | null;

            const message =
                errorData?.message ??
                errorData?.error ??
                `Request failed with status ${response.status}`;

            throw new MessengerApiError(
                message,
                response.status,
                errorData
            );
        }

        return data as T;
    }

    return {
        baseURL,
        request
    };
}
