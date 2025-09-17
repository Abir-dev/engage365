import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
	ChatMessage,
	ChatSessionState,
	ChatTab,
	defaultChatConfig,
	Intent,
	NavigationResult,
	SearchResponse,
} from "../types/chat";
import { classifyIntent } from "../utils/intentClassifier";
import { classifyAdvancedIntent } from "../utils/advancedIntentClassifier";
import { clampMessages, createAssistantMessage, createUserMessage } from "../utils/messageParser";
import { chatApi } from "../services/chatApi";
import { searchApi } from "../services/searchApi";
import { navigationApi } from "../services/navigationApi";

type ChatStore = ChatSessionState & {
	sessionHistory: ChatMessage[][];
	setActiveTab: (tab: ChatTab) => void;
	addMessage: (message: ChatMessage) => void;
	clearMessages: (tab?: ChatTab) => void;
	startNewSession: () => void;
	sendMessage: (text: string) => Promise<void>;
	setCurrentSection: (section?: string) => void;
};

const MAX_MESSAGES = 200;

export const useChat = create<ChatStore>()(
	persist(
		(set, get) => ({
			messages: [],
			sessionHistory: [],
			activeTab: "project",
			typing: { isTyping: false },
			currentSection: undefined,

			setActiveTab: (tab) => set({ activeTab: tab }),

			addMessage: (message) =>
				set((state) => ({ messages: clampMessages([...state.messages, message], MAX_MESSAGES) })),

			clearMessages: (tab) =>
				set((state) => ({
					messages: tab ? state.messages.filter((m) => m.tab !== tab) : [],
				})),

			startNewSession: () =>
				set((state) => ({
					sessionHistory: state.messages.length ? [...state.sessionHistory, state.messages] : state.sessionHistory,
					messages: [],
					typing: { isTyping: false },
				})),

			setCurrentSection: (section) => set({ currentSection: section }),

			sendMessage: async (text: string) => {
				const { activeTab, currentSection } = get();
				const userMsg = createUserMessage(text, activeTab);
				set((state) => ({ messages: [...state.messages, userMsg], typing: { isTyping: true } }));

				try {
					// Quick commands
					const lower = text.trim().toLowerCase();
					if (lower.includes("create employee")) {
						const reply = createAssistantMessage(
							"Opening the create lead form...",
							activeTab,
							{ action: "open-create-employee-modal" }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
						window.dispatchEvent(new CustomEvent("chatbot-action", { detail: { type: "open-create-employee-modal" } }));
						return;
					}
					if (lower.includes("create lead") || lower.includes("new lead")) {
						const reply = createAssistantMessage(
							"Opening the create lead form...",
							activeTab,
							{ action: "open-create-lead-modal" }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
						window.dispatchEvent(new CustomEvent("chatbot-action", { detail: { type: "open-create-lead-modal" } }));
						return;
					}

					const intent: Intent = classifyAdvancedIntent(text, { 
						currentSection: get().currentSection,
						userRole: "admin" // TODO: Get from user context
					});
					if (intent.type === "navigate") {
						const nav: NavigationResult = await navigationApi.generateNavigation(text, intent.section);
						if (nav.success && nav.route) {
							const label = intent.section ? intent.section : nav.route.replace("/", "");
							const reply = createAssistantMessage(`Opening my ${label}`, activeTab, { nav });
							set((state) => ({ messages: [...state.messages, reply] }));
							window.dispatchEvent(new CustomEvent("chatbot-navigate", { detail: { route: nav.route, label } }));
						} else {
							const reply = createAssistantMessage(nav.message || "I couldn't determine where to navigate.", activeTab, { nav });
							set((state) => ({ messages: [...state.messages, reply] }));
						}
					} else if (intent.type === "search") {
						const res: SearchResponse = await searchApi.searchWeb(text);
						const reply = createAssistantMessage(
							res.results
								.slice(0, 5)
								.map((r, i) => `${i + 1}. ${r.title} - ${r.url}\n${r.snippet}`)
								.join("\n\n") || "No results found.",
							activeTab,
							{ res }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
					} else if (intent.type === "view_lead") {
						const reply = createAssistantMessage(
							"Searching for lead details...",
							activeTab,
							{ action: "view_lead", query: text }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
						window.dispatchEvent(new CustomEvent("chatbot-action", { detail: { type: "view_lead", query: text } }));
					} else if (intent.type === "edit_lead") {
						const reply = createAssistantMessage(
							"Opening lead edit form...",
							activeTab,
							{ action: "edit_lead", query: text }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
						window.dispatchEvent(new CustomEvent("chatbot-action", { detail: { type: "edit_lead", query: text } }));
					} else if (intent.type === "bulk_update") {
						const reply = createAssistantMessage(
							"Preparing bulk update operation...",
							activeTab,
							{ action: "bulk_update", payload: intent.payload }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
						window.dispatchEvent(new CustomEvent("chatbot-action", { detail: { type: "bulk_update", payload: intent.payload } }));
					} else if (intent.type === "bulk_delete") {
						const reply = createAssistantMessage(
							"Preparing bulk delete operation...",
							activeTab,
							{ action: "bulk_delete", payload: intent.payload }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
						window.dispatchEvent(new CustomEvent("chatbot-action", { detail: { type: "bulk_delete", payload: intent.payload } }));
					} else if (intent.type === "analytics") {
						const reply = createAssistantMessage(
							"Generating analytics report...",
							activeTab,
							{ action: "analytics", payload: intent.payload }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
						window.dispatchEvent(new CustomEvent("chatbot-action", { detail: { type: "analytics", payload: intent.payload } }));
					} else if (intent.type === "advanced_lead_search") {
						const reply = createAssistantMessage(
							"Searching leads with advanced criteria...",
							activeTab,
							{ action: "advanced_lead_search", payload: intent.payload }
						);
						set((state) => ({ messages: [...state.messages, reply] }));
						window.dispatchEvent(new CustomEvent("chatbot-action", { detail: { type: "advanced_lead_search", payload: intent.payload } }));
					} else {
						const res = await chatApi.send(text, { tab: activeTab, context: { currentSection } });
						set((state) => ({ messages: [...state.messages, ...res.messages] }));
					}
				} catch (err: unknown) {
					const reply = createAssistantMessage(
						"Sorry, something went wrong. Please try again.",
						get().activeTab,
						{ error: err }
					);
					set((state) => ({ messages: [...state.messages, reply] }));
				} finally {
					set({ typing: { isTyping: false } });
				}
			},
		}),
		{ name: `${defaultChatConfig.storageKey}-store` }
	)
);


