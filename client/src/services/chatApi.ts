import { ChatApiResponse, SendMessageOptions, defaultChatConfig } from "../types/chat";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const res = await fetch(`${defaultChatConfig.apiBaseUrl}${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		...init,
	});
	if (!res.ok) {
		throw new Error(`API error: ${res.status}`);
	}
	return (await res.json()) as T;
}

export const chatApi = {
	async send(text: string, options?: SendMessageOptions): Promise<ChatApiResponse> {
		return request<ChatApiResponse>(`/chat`, {
			body: JSON.stringify({ text, ...options }),
		});
	},
};





