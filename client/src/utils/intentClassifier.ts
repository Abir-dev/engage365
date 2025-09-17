import { Intent, IntentType, SECTION_ROUTES } from "../types/chat";

const NAVIGATION_KEYWORDS: Record<string, string[]> = {
	leads: ["lead", "leads"],
	contacts: ["contact", "contacts"],
	dashboard: ["dashboard", "home"],
	campaigns: ["campaign", "campaigns", "marketing"],
	reports: ["report", "reports", "analytics"],
	settings: ["setting", "settings", "preferences"],
	pipeline: ["pipeline", "deal", "opportunity"],
};

const NAVIGATION_VERBS = [
	"go",
	"navigate",
	"open",
	"take",
	"show",
	"jump",
	"switch",
];

export function classifyIntent(input: string): Intent {
	const text = input.trim().toLowerCase();

	// Navigation intent
	const mentionsNavVerb = NAVIGATION_VERBS.some((v) => text.startsWith(v) || text.includes(` ${v} `));
	let matchedSection: string | undefined;
	for (const [section, keywords] of Object.entries(NAVIGATION_KEYWORDS)) {
		if (keywords.some((k) => text.includes(k))) {
			matchedSection = section;
			break;
		}
	}
	if ((mentionsNavVerb || text.includes("open") || text.includes("take me")) && matchedSection && SECTION_ROUTES[matchedSection]) {
		return { type: "navigate", section: matchedSection } satisfies Intent;
	}

	// Search intent indicators
	const searchSignals = ["search", "find", "what is", "latest", "news", "definition"];
	if (searchSignals.some((s) => text.startsWith(s) || text.includes(` ${s} `))) {
		return { type: "search" } satisfies Intent;
	}

	// Content generation signals
	const contentSignals = ["write", "draft", "generate", "create template", "email", "summary", "proposal", "contract"];
	if (contentSignals.some((s) => text.includes(s))) {
		return { type: "content_generation" } satisfies Intent;
	}

	// Utility
	const utilitySignals = ["convert", "calculate", "define", "timezone", "unit", "currency"];
	if (utilitySignals.some((s) => text.includes(s))) {
		return { type: "utility" } satisfies Intent;
	}

	// Lead-specific actions
	if (text.includes("open lead details") || text.includes("view lead details") || text.includes("show lead details")) {
		return { type: "view_lead" } satisfies Intent;
	}
	if (text.includes("edit lead") || text.includes("modify lead") || text.includes("update lead")) {
		return { type: "edit_lead" } satisfies Intent;
	}

	// Knowledge base default for project tab-like questions
	const kbSignals = ["how do i", "how to", "where do i", "help", "troubleshoot"];
	if (kbSignals.some((s) => text.includes(s))) {
		return { type: "knowledge_base" } satisfies Intent;
	}

	return { type: "unknown" } satisfies Intent;
}

export function isNavigationIntent(intent: Intent): boolean {
	return intent.type === ("navigate" as IntentType);
}


