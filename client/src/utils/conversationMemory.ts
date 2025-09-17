import { ChatMessage } from "../types/chat";

export interface ConversationContext {
	userPreferences: {
		preferredLanguage: string;
		timezone: string;
		dateFormat: string;
	};
	recentTopics: string[];
	userRole: string;
	currentSection: string;
	interactionHistory: {
		action: string;
		timestamp: number;
		success: boolean;
	}[];
}

export interface MemoryEntry {
	id: string;
	key: string;
	value: any;
	timestamp: number;
	context: string;
	importance: number; // 1-10 scale
}

class ConversationMemory {
	private memory: Map<string, MemoryEntry> = new Map();
	private context: ConversationContext = {
		userPreferences: {
			preferredLanguage: 'en',
			timezone: 'UTC',
			dateFormat: 'MM/DD/YYYY'
		},
		recentTopics: [],
		userRole: 'admin',
		currentSection: 'dashboard',
		interactionHistory: []
	};

	// Store important information from conversation
	store(key: string, value: any, context: string = 'general', importance: number = 5): void {
		const entry: MemoryEntry = {
			id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
			key,
			value,
			timestamp: Date.now(),
			context,
			importance
		};
		
		this.memory.set(key, entry);
		
		// Clean up old, low-importance entries
		this.cleanup();
	}

	// Retrieve stored information
	retrieve(key: string): any | null {
		const entry = this.memory.get(key);
		return entry ? entry.value : null;
	}

	// Get context for current conversation
	getContext(): ConversationContext {
		return { ...this.context };
	}

	// Update context
	updateContext(updates: Partial<ConversationContext>): void {
		this.context = { ...this.context, ...updates };
	}

	// Extract and store information from messages
	processMessages(messages: ChatMessage[]): void {
		const recentMessages = messages.slice(-10); // Last 10 messages
		
		recentMessages.forEach(message => {
			if (message.role === 'user') {
				// Extract user preferences
				this.extractPreferences(message.text);
				
				// Track recent topics
				this.trackTopics(message.text);
				
				// Store important user information
				this.extractUserInfo(message.text);
			}
		});
	}

	// Extract user preferences from messages
	private extractPreferences(text: string): void {
		const lowerText = text.toLowerCase();
		
		// Language preferences
		if (lowerText.includes('language') || lowerText.includes('lang')) {
			const langMatch = text.match(/(?:language|lang)[\s:]+(\w+)/i);
			if (langMatch) {
				this.store('preferred_language', langMatch[1], 'preferences', 8);
				this.context.userPreferences.preferredLanguage = langMatch[1];
			}
		}
		
		// Timezone preferences
		if (lowerText.includes('timezone') || lowerText.includes('time zone')) {
			const tzMatch = text.match(/(?:timezone|time zone)[\s:]+([^\s,]+)/i);
			if (tzMatch) {
				this.store('timezone', tzMatch[1], 'preferences', 8);
				this.context.userPreferences.timezone = tzMatch[1];
			}
		}
	}

	// Track conversation topics
	private trackTopics(text: string): void {
		const topics = this.extractTopics(text);
		topics.forEach(topic => {
			if (!this.context.recentTopics.includes(topic)) {
				this.context.recentTopics.unshift(topic);
				if (this.context.recentTopics.length > 10) {
					this.context.recentTopics.pop();
				}
			}
		});
	}

	// Extract topics from text
	private extractTopics(text: string): string[] {
		const topicKeywords = [
			'leads', 'contacts', 'campaigns', 'reports', 'analytics',
			'email', 'phone', 'meeting', 'proposal', 'contract',
			'pipeline', 'conversion', 'sales', 'marketing', 'crm'
		];
		
		const topics: string[] = [];
		const lowerText = text.toLowerCase();
		
		topicKeywords.forEach(keyword => {
			if (lowerText.includes(keyword)) {
				topics.push(keyword);
			}
		});
		
		return topics;
	}

	// Extract user information
	private extractUserInfo(text: string): void {
		// Email addresses
		const emailMatch = text.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
		if (emailMatch) {
			this.store('user_email', emailMatch[0], 'user_info', 9);
		}
		
		// Phone numbers
		const phoneMatch = text.match(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/);
		if (phoneMatch) {
			this.store('user_phone', phoneMatch[0], 'user_info', 7);
		}
		
		// Company names
		const companyMatch = text.match(/(?:company|firm|organization)[\s:]+([^,.\n]+)/i);
		if (companyMatch) {
			this.store('user_company', companyMatch[1].trim(), 'user_info', 8);
		}
	}

	// Record interaction for learning
	recordInteraction(action: string, success: boolean): void {
		this.context.interactionHistory.unshift({
			action,
			timestamp: Date.now(),
			success
		});
		
		// Keep only last 50 interactions
		if (this.context.interactionHistory.length > 50) {
			this.context.interactionHistory.pop();
		}
	}

	// Get personalized suggestions based on memory
	getPersonalizedSuggestions(): string[] {
		const suggestions: string[] = [];
		
		// Based on recent topics
		if (this.context.recentTopics.includes('leads')) {
			suggestions.push('Show me recent lead activity');
			suggestions.push('Create a new lead');
		}
		
		if (this.context.recentTopics.includes('analytics')) {
			suggestions.push('Generate performance report');
			suggestions.push('Show conversion metrics');
		}
		
		// Based on user role
		if (this.context.userRole === 'admin') {
			suggestions.push('Manage team members');
			suggestions.push('View system settings');
		}
		
		// Based on current section
		if (this.context.currentSection === 'leads') {
			suggestions.push('Filter leads by status');
			suggestions.push('Export lead data');
		}
		
		return suggestions.slice(0, 4); // Return top 4 suggestions
	}

	// Clean up old, low-importance entries
	private cleanup(): void {
		const now = Date.now();
		const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
		
		for (const [key, entry] of this.memory.entries()) {
			const age = now - entry.timestamp;
			if (age > maxAge && entry.importance < 7) {
				this.memory.delete(key);
			}
		}
	}

	// Get memory summary for debugging
	getMemorySummary(): { totalEntries: number; contexts: string[]; recentTopics: string[] } {
		const contexts = Array.from(new Set(Array.from(this.memory.values()).map(e => e.context)));
		return {
			totalEntries: this.memory.size,
			contexts,
			recentTopics: this.context.recentTopics
		};
	}

	// Clear all memory (for testing or privacy)
	clear(): void {
		this.memory.clear();
		this.context = {
			userPreferences: {
				preferredLanguage: 'en',
				timezone: 'UTC',
				dateFormat: 'MM/DD/YYYY'
			},
			recentTopics: [],
			userRole: 'admin',
			currentSection: 'dashboard',
			interactionHistory: []
		};
	}
}

// Export singleton instance
export const conversationMemory = new ConversationMemory();
