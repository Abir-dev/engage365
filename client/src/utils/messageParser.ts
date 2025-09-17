import { ChatMessage, ChatTab } from "../types/chat";

export function createUserMessage(text: string, tab: ChatTab): ChatMessage {
	return {
		id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
		role: "user",
		text,
		tab,
		timestamp: Date.now(),
	};
}

export function createAssistantMessage(text: string, tab: ChatTab, meta?: Record<string, unknown>): ChatMessage {
	return {
		id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
		role: "assistant",
		text,
		tab,
		timestamp: Date.now(),
		meta,
	};
}

export function clampMessages(messages: ChatMessage[], max: number): ChatMessage[] {
	if (messages.length <= max) return messages;
	return messages.slice(messages.length - max);
}





