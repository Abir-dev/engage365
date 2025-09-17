export type ChatTab = "project" | "general";

export interface ChatMessage {
	id: string;
	role: "user" | "assistant" | "system";
	text: string;
	tab: ChatTab;
	timestamp: number;
	meta?: Record<string, unknown>;
}

export interface TypingState {
	isTyping: boolean;
	message?: string;
}

export interface ChatSessionState {
	messages: ChatMessage[];
	activeTab: ChatTab;
	typing: TypingState;
	currentSection?: string;
}

export interface SendMessageOptions {
	tab?: ChatTab;
	context?: {
		currentSection?: string;
	};
}

export interface NavigationResult {
	success: boolean;
	route?: string;
	code?: string;
	message?: string;
}

export interface SearchResultItem {
	title: string;
	url: string;
	snippet: string;
}

export interface SearchResponse {
	query: string;
	results: SearchResultItem[];
	source: "web" | "local";
}

export interface ChatApiResponse {
	messages: ChatMessage[];
	usage?: {
		inputTokens?: number;
		outputTokens?: number;
		costUsd?: number;
	};
}

export interface ErrorResponse {
	status: number;
	message: string;
	code?: string;
	details?: unknown;
}

export type IntentType =
	| "navigate"
	| "knowledge_base"
	| "search"
	| "content_generation"
	| "utility"
	| "view_lead"
	| "edit_lead"
	| "bulk_update"
	| "bulk_delete"
	| "bulk_assign"
	| "analytics"
	| "advanced_lead_search"
	| "complex_task"
	| "unknown";

export interface Intent {
	type: IntentType;
	section?: string;
	payload?: Record<string, unknown>;
}

export const SECTION_ROUTES: Record<string, string> = {
	leads: "/leads",
	contacts: "/contacts",
	dashboard: "/dashboard",
	campaigns: "/campaigns",
	reports: "/reports",
	settings: "/settings",
	pipeline: "/pipeline",
};

export interface ChatConfig {
	projectName?: string;
	apiBaseUrl?: string;
	searchApiKey?: string;
	enableWebsocket?: boolean;
	storageKey?: string;
}

export const defaultChatConfig: Required<Pick<ChatConfig, "apiBaseUrl" | "enableWebsocket" | "storageKey">> = {
	apiBaseUrl: "/api",
	enableWebsocket: false,
	storageKey: "engage365-chatbot",
};





