import { SearchResponse, defaultChatConfig } from "../types/chat";

async function request<T>(path: string, body: unknown): Promise<T> {
	const res = await fetch(`${defaultChatConfig.apiBaseUrl}${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	if (!res.ok) throw new Error(`API error: ${res.status}`);
	return (await res.json()) as T;
}

export const searchApi = {
	async searchWeb(query: string): Promise<SearchResponse> {
		return request<SearchResponse>(`/search`, { query });
	},
};





