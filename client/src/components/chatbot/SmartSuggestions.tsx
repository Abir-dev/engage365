import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { 
	Zap, 
	Users, 
	BarChart3, 
	FileText, 
	Settings, 
	Search, 
	Plus,
	TrendingUp,
	Clock,
	Target
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface SmartSuggestionsProps {
	activeTab: "project" | "general";
	currentSection?: string;
	userRole?: string;
	onSuggestionClick: (suggestion: string) => void;
}

const PROJECT_SUGGESTIONS = [
	{
		icon: <Users size={16} />,
		text: "Show me all leads",
		category: "navigation",
		keywords: ["leads", "view", "show"]
	},
	{
		icon: <Plus size={16} />,
		text: "Create new lead",
		category: "action",
		keywords: ["create", "new", "lead"]
	},
	{
		icon: <BarChart3 size={16} />,
		text: "Generate analytics report",
		category: "analytics",
		keywords: ["analytics", "report", "metrics"]
	},
	{
		icon: <Target size={16} />,
		text: "Bulk update lead status",
		category: "bulk",
		keywords: ["bulk", "update", "status"]
	},
	{
		icon: <Search size={16} />,
		text: "Find leads by email",
		category: "search",
		keywords: ["find", "search", "email"]
	},
	{
		icon: <TrendingUp size={16} />,
		text: "Show conversion rates",
		category: "analytics",
		keywords: ["conversion", "rates", "performance"]
	}
];

const GENERAL_SUGGESTIONS = [
	{
		icon: <FileText size={16} />,
		text: "Write professional email",
		category: "content",
		keywords: ["email", "write", "professional"]
	},
	{
		icon: <BarChart3 size={16} />,
		text: "Calculate ROI",
		category: "utility",
		keywords: ["calculate", "roi", "return"]
	},
	{
		icon: <Search size={16} />,
		text: "Search latest trends",
		category: "search",
		keywords: ["search", "trends", "latest"]
	},
	{
		icon: <Clock size={16} />,
		text: "Convert timezone",
		category: "utility",
		keywords: ["convert", "timezone", "time"]
	},
	{
		icon: <FileText size={16} />,
		text: "Generate meeting summary",
		category: "content",
		keywords: ["meeting", "summary", "generate"]
	},
	{
		icon: <Settings size={16} />,
		text: "Define CRM terms",
		category: "knowledge",
		keywords: ["define", "crm", "terms"]
	}
];

export function SmartSuggestions({ activeTab, currentSection, userRole, onSuggestionClick }: SmartSuggestionsProps) {
	const [suggestions, setSuggestions] = useState(PROJECT_SUGGESTIONS);
	const [filteredSuggestions, setFilteredSuggestions] = useState(PROJECT_SUGGESTIONS);

	useEffect(() => {
		const baseSuggestions = activeTab === "project" ? PROJECT_SUGGESTIONS : GENERAL_SUGGESTIONS;
		setSuggestions(baseSuggestions);
		
		// Filter suggestions based on current section and user role
		let filtered = baseSuggestions;
		
		// Role-based filtering
		if (userRole === "employee") {
			filtered = filtered.filter(s => 
				!s.keywords.includes("bulk") && 
				!s.keywords.includes("analytics") &&
				s.category !== "bulk"
			);
		}
		
		// Section-based filtering
		if (currentSection) {
			filtered = filtered.filter(s => 
				s.keywords.some(k => k.includes(currentSection)) ||
				s.category === "navigation" ||
				s.category === "utility"
			);
		}
		
		setFilteredSuggestions(filtered.slice(0, 4)); // Show top 4 suggestions
	}, [activeTab, currentSection, userRole]);

	const getCategoryColor = (category: string) => {
		switch (category) {
			case "navigation": return "bg-blue-100 text-blue-700";
			case "action": return "bg-green-100 text-green-700";
			case "analytics": return "bg-purple-100 text-purple-700";
			case "bulk": return "bg-orange-100 text-orange-700";
			case "search": return "bg-indigo-100 text-indigo-700";
			case "content": return "bg-pink-100 text-pink-700";
			case "utility": return "bg-gray-100 text-gray-700";
			case "knowledge": return "bg-yellow-100 text-yellow-700";
			default: return "bg-gray-100 text-gray-700";
		}
	};

	return (
		<div className="p-3 border-b bg-gradient-to-r from-slate-50 to-blue-50">
			<div className="flex items-center justify-between mb-2">
				<div className="flex items-center space-x-2">
					<Zap size={14} className="text-blue-600" />
					<span className="text-sm font-medium text-slate-700">Smart Suggestions</span>
				</div>
				<Badge variant="secondary" className="text-xs">
					{activeTab === "project" ? "CRM" : "General"}
				</Badge>
			</div>
			
			<AnimatePresence>
				<div className="grid grid-cols-2 gap-2">
					{filteredSuggestions.map((suggestion, index) => (
						<motion.div
							key={suggestion.text}
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							exit={{ opacity: 0, y: -10 }}
							transition={{ delay: index * 0.1 }}
						>
							<Button
								variant="ghost"
								size="sm"
								className="w-full h-auto p-2 text-left justify-start hover:bg-white hover:shadow-sm transition-all duration-200"
								onClick={() => onSuggestionClick(suggestion.text)}
							>
								<div className="flex items-center space-x-2 w-full">
									<div className="text-slate-600">
										{suggestion.icon}
									</div>
									<div className="flex-1 min-w-0">
										<div className="text-xs font-medium text-slate-700 truncate">
											{suggestion.text}
										</div>
										<Badge 
											variant="secondary" 
											className={`text-[10px] px-1 py-0 ${getCategoryColor(suggestion.category)}`}
										>
											{suggestion.category}
										</Badge>
									</div>
								</div>
							</Button>
						</motion.div>
					))}
				</div>
			</AnimatePresence>
		</div>
	);
}
