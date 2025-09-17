import { NavigationResult, SECTION_ROUTES, defaultChatConfig } from "../types/chat";
import { getNavigationCode } from "../hooks/useNavigation";

async function request<T>(path: string, body: unknown): Promise<T> {
	const res = await fetch(`${defaultChatConfig.apiBaseUrl}${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	if (!res.ok) throw new Error(`API error: ${res.status}`);
	return (await res.json()) as T;
}

export const navigationApi = {
	async generateNavigation(input: string, section?: string): Promise<NavigationResult> {
		const target = section && SECTION_ROUTES[section] ? SECTION_ROUTES[section] : undefined;
		if (target) {
			return {
				success: true,
				route: target,
				code: getNavigationCode(target),
				message: `Navigate to ${target}`,
			};
		}
		return request<NavigationResult>(`/navigate`, { input });
	},
};





