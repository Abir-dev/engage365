interface KBEntry {
	q: RegExp;
	a: string;
}

const KB: KBEntry[] = [
	{
		q: /create (a )?new lead|new lead|add lead/i,
		a: `To create a new lead:
1) Go to Leads
2) Click "Create Lead"
3) Fill details (name, email, phone, source)
4) Assign owner (optional)
5) Save`.
	},
	{
		q: /contact(s)? list|find my contact/i,
		a: `Your contacts are under Contacts. Use filters by owner, tag, or last activity. Sort by last touch to prioritize outreach.`,
	},
	{
		q: /email automation|automation setup|sequence/i,
		a: `Set up email automation:
1) Go to Campaigns → Automations
2) Create a sequence
3) Add steps (email, wait, condition)
4) Set enrollment triggers
5) Test with a sample lead
6) Activate`.
	},
	{
		q: /reports|analytics/i,
		a: `Reports provide pipeline metrics, conversion rates, and activity breakdowns. Customize date range, owners, and segments to analyze performance.`,
	},
];

export function queryKnowledgeBase(question: string): string | undefined {
	for (const entry of KB) {
		if (entry.q.test(question)) return entry.a;
	}
	return undefined;
}





