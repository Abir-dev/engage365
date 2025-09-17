import { Intent, NavigationResult, SECTION_ROUTES } from "../../types/chat";
import { getNavigationCode } from "../../hooks/useNavigation";

export function handleNavigation(intent: Intent): NavigationResult {
	if (intent.type !== "navigate" || !intent.section) {
		return { success: false, message: "No navigation target found" };
	}
	const route = SECTION_ROUTES[intent.section];
	if (!route) return { success: false, message: "Unknown section" };
	return {
		success: true,
		route,
		code: getNavigationCode(route),
		message: `Navigate to ${route}`,
	};
}





