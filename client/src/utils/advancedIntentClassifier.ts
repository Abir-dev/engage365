import { Intent, IntentType, SECTION_ROUTES } from "../types/chat";

// Advanced keyword mappings for better intent recognition
const ADVANCED_NAVIGATION_KEYWORDS: Record<string, string[]> = {
	leads: ["lead", "leads", "prospect", "prospects", "customer", "customers", "client", "clients"],
	contacts: ["contact", "contacts", "person", "people", "individual", "individuals"],
	dashboard: ["dashboard", "home", "main", "overview", "summary", "analytics"],
	campaigns: ["campaign", "campaigns", "marketing", "email", "sequence", "automation"],
	reports: ["report", "reports", "analytics", "metrics", "statistics", "data", "insights"],
	settings: ["setting", "settings", "preferences", "config", "configuration", "admin"],
	pipeline: ["pipeline", "deal", "deals", "opportunity", "opportunities", "sales", "funnel"],
};

const NAVIGATION_VERBS = [
	"go", "navigate", "open", "take", "show", "jump", "switch", "visit", "access", "view", "display"
];

const BULK_OPERATION_KEYWORDS = [
	"bulk", "batch", "multiple", "all", "selected", "mass", "group", "several", "many"
];

const ANALYTICS_KEYWORDS = [
	"analytics", "metrics", "statistics", "performance", "conversion", "rate", "trend", "insight", "report"
];

const SEARCH_PATTERNS = [
	"find", "search", "look for", "locate", "discover", "identify", "get", "retrieve"
];

const COMPARISON_KEYWORDS = [
	"compare", "vs", "versus", "against", "difference", "better", "worse", "higher", "lower"
];

// Advanced lead search patterns
const LEAD_SEARCH_PATTERNS = {
	byName: /(?:lead|contact|customer|client)\s+(?:named|called|with\s+name)\s+([^,]+)/i,
	byEmail: /(?:lead|contact|customer|client)\s+(?:with\s+)?email\s+([^\s]+)/i,
	byPhone: /(?:lead|contact|customer|client)\s+(?:with\s+)?phone\s+([^\s]+)/i,
	byStatus: /(?:lead|contact|customer|client)\s+(?:with\s+)?status\s+([^\s]+)/i,
	byValue: /(?:lead|contact|customer|client)\s+(?:with\s+)?value\s+([^\s]+)/i,
};

// Complex task patterns
const COMPLEX_TASK_PATTERNS = {
	bulkUpdate: /(?:update|change|modify)\s+(?:all|bulk|multiple|selected)\s+([^,]+)/i,
	bulkDelete: /(?:delete|remove)\s+(?:all|bulk|multiple|selected)\s+([^,]+)/i,
	bulkAssign: /(?:assign|give)\s+(?:all|bulk|multiple|selected)\s+([^,]+)\s+to\s+([^,]+)/i,
	generateReport: /(?:generate|create|make)\s+(?:a\s+)?(?:report|summary|analysis)\s+(?:for|of|about)\s+([^,]+)/i,
	compareData: /(?:compare|analyze)\s+([^,]+)\s+(?:vs|versus|against)\s+([^,]+)/i,
};

export function classifyAdvancedIntent(input: string, context?: { currentSection?: string; userRole?: string }): Intent {
	const text = input.trim().toLowerCase();
	
	// Enhanced navigation detection
	const mentionsNavVerb = NAVIGATION_VERBS.some((v) => text.startsWith(v) || text.includes(` ${v} `));
	let matchedSection: string | undefined;
	
	for (const [section, keywords] of Object.entries(ADVANCED_NAVIGATION_KEYWORDS)) {
		if (keywords.some((k) => text.includes(k))) {
			matchedSection = section;
			break;
		}
	}
	
	if ((mentionsNavVerb || text.includes("open") || text.includes("take me")) && matchedSection && SECTION_ROUTES[matchedSection]) {
		return { 
			type: "navigate", 
			section: matchedSection,
			payload: { confidence: 0.9, context: context?.currentSection }
		} satisfies Intent;
	}

	// Bulk operations detection
	if (BULK_OPERATION_KEYWORDS.some(k => text.includes(k))) {
		if (text.includes("update") || text.includes("modify") || text.includes("change")) {
			return { type: "bulk_update", payload: { operation: "update", target: extractTarget(text) } } satisfies Intent;
		}
		if (text.includes("delete") || text.includes("remove")) {
			return { type: "bulk_delete", payload: { operation: "delete", target: extractTarget(text) } } satisfies Intent;
		}
		if (text.includes("assign") || text.includes("give")) {
			return { type: "bulk_assign", payload: { operation: "assign", target: extractTarget(text) } } satisfies Intent;
		}
	}

	// Analytics and reporting
	if (ANALYTICS_KEYWORDS.some(k => text.includes(k))) {
		return { type: "analytics", payload: { query: text, context: context?.currentSection } } satisfies Intent;
	}

	// Advanced lead operations
	if (text.includes("lead") || text.includes("contact") || text.includes("customer")) {
		// Lead search with specific criteria
		for (const [type, pattern] of Object.entries(LEAD_SEARCH_PATTERNS)) {
			const match = text.match(pattern);
			if (match) {
				return { 
					type: "advanced_lead_search", 
					payload: { searchType: type, criteria: match[1], query: text }
				} satisfies Intent;
			}
		}
		
		// Standard lead operations
		if (text.includes("open lead details") || text.includes("view lead details") || text.includes("show lead details")) {
			return { type: "view_lead", payload: { query: text } } satisfies Intent;
		}
		if (text.includes("edit lead") || text.includes("modify lead") || text.includes("update lead")) {
			return { type: "edit_lead", payload: { query: text } } satisfies Intent;
		}
	}

	// Complex task detection
	for (const [taskType, pattern] of Object.entries(COMPLEX_TASK_PATTERNS)) {
		const match = text.match(pattern);
		if (match) {
			return { 
				type: taskType as IntentType, 
				payload: { 
					task: taskType, 
					parameters: match.slice(1), 
					query: text,
					confidence: 0.8
				}
			} satisfies Intent;
		}
	}

	// Search intent with enhanced patterns
	if (SEARCH_PATTERNS.some((s) => text.startsWith(s) || text.includes(` ${s} `))) {
		return { type: "search", payload: { query: text, enhanced: true } } satisfies Intent;
	}

	// Content generation with context awareness
	const contentSignals = ["write", "draft", "generate", "create template", "email", "summary", "proposal", "contract"];
	if (contentSignals.some((s) => text.includes(s))) {
		return { 
			type: "content_generation", 
			payload: { 
				contentType: detectContentType(text), 
				context: context?.currentSection,
				userRole: context?.userRole
			}
		} satisfies Intent;
	}

	// Utility operations
	const utilitySignals = ["convert", "calculate", "define", "timezone", "unit", "currency", "format"];
	if (utilitySignals.some((s) => text.includes(s))) {
		return { type: "utility", payload: { operation: detectUtilityOperation(text) } } satisfies Intent;
	}

	// Knowledge base with context
	const kbSignals = ["how do i", "how to", "where do i", "help", "troubleshoot", "guide", "tutorial"];
	if (kbSignals.some((s) => text.includes(s))) {
		return { 
			type: "knowledge_base", 
			payload: { 
				query: text, 
				context: context?.currentSection,
				userRole: context?.userRole
			}
		} satisfies Intent;
	}

	return { type: "unknown", payload: { query: text, confidence: 0.1 } } satisfies Intent;
}

function extractTarget(text: string): string {
	// Extract the target entity from bulk operation text
	const patterns = [
		/(?:all|bulk|multiple|selected)\s+([^,]+)/i,
		/(?:update|change|modify|delete|remove|assign)\s+([^,]+)/i
	];
	
	for (const pattern of patterns) {
		const match = text.match(pattern);
		if (match) return match[1].trim();
	}
	
	return "leads"; // default
}

function detectContentType(text: string): string {
	if (text.includes("email")) return "email";
	if (text.includes("proposal")) return "proposal";
	if (text.includes("contract")) return "contract";
	if (text.includes("summary")) return "summary";
	if (text.includes("template")) return "template";
	return "general";
}

function detectUtilityOperation(text: string): string {
	if (text.includes("convert")) return "convert";
	if (text.includes("calculate")) return "calculate";
	if (text.includes("define")) return "define";
	if (text.includes("format")) return "format";
	return "general";
}

export function isAdvancedIntent(intent: Intent): boolean {
	const advancedTypes = [
		"bulk_update", "bulk_delete", "bulk_assign", "analytics", 
		"advanced_lead_search", "complex_task"
	];
	return advancedTypes.includes(intent.type as string);
}
