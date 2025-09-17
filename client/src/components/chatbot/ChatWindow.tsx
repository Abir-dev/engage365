import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { useChat } from "../../hooks/useChat";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { SmartSuggestions } from "./SmartSuggestions";
import { ChatSettings } from "./ChatSettings";
import { History, Settings, Zap, Brain, Sparkles, Mic, MicOff } from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";

interface Props {
	onClose?: () => void;
}

export function ChatWindow({ onClose }: Props) {
	const { activeTab, setActiveTab, sendMessage, currentSection } = useChat((s) => ({ 
		activeTab: s.activeTab, 
		setActiveTab: s.setActiveTab,
		sendMessage: s.sendMessage,
		currentSection: s.currentSection
	}));
	const [showHistory, setShowHistory] = useState(false);
	const [showSettings, setShowSettings] = useState(false);
	const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);

	return (
		<div className="rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(8,112,184,0.2)] bg-gradient-to-br from-white to-slate-50 border border-slate-200 backdrop-blur-sm">
			{/* Enhanced Header */}
			<div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-50 to-purple-50 border-b border-slate-200">
				<div className="flex items-center space-x-2">
					<div className="flex items-center space-x-2">
						<div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
							<Brain size={16} className="text-white" />
						</div>
						<div>
							<div className="font-semibold text-slate-800 flex items-center space-x-1">
								<span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Engage</span>
								<span className="text-slate-700">365</span>
								<Badge variant="secondary" className="ml-2 text-xs">
									<Sparkles size={10} className="mr-1" />
									AI
								</Badge>
							</div>
							<div className="text-xs text-slate-500">Intelligent Assistant</div>
						</div>
					</div>
				</div>
				<div className="flex items-center space-x-2">
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setIsVoiceEnabled(!isVoiceEnabled)}
						className="h-8 w-8 p-0"
					>
						{isVoiceEnabled ? <Mic size={16} className="text-green-600" /> : <MicOff size={16} />}
					</Button>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => setShowSettings(!showSettings)}
						className="h-8 w-8 p-0"
					>
						<Settings size={16} />
					</Button>
					{onClose && (
						<Button
							variant="ghost"
							size="sm"
							onClick={onClose}
							className="h-8 w-8 p-0 text-slate-500 hover:text-slate-700"
							aria-label="Close"
						>
							✕
						</Button>
					)}
				</div>
			</div>
			<div className="w-full h-[520px] flex flex-col">
				<Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="flex-1 flex flex-col">
					<TabsList className="grid grid-cols-3 bg-gradient-to-r from-slate-100 to-slate-200 p-1 rounded-lg">
						<TabsTrigger value="project" className="flex items-center space-x-1">
							<Zap size={14} />
							<span>Project</span>
						</TabsTrigger>
						<TabsTrigger value="general" className="flex items-center space-x-1">
							<Brain size={14} />
							<span>General</span>
						</TabsTrigger>
						<Button
							variant="ghost"
							size="sm"
							className="text-xs text-slate-600 hover:text-slate-800 px-2 h-8"
							onClick={() => setShowHistory((v) => !v)}
						>
							<History size={14} className="mr-1" />
							History
						</Button>
					</TabsList>
					<TabsContent value="project" className="flex-1 flex flex-col">
						<SmartSuggestions 
							activeTab="project"
							currentSection={currentSection}
							userRole="admin" // TODO: Get from context
							onSuggestionClick={sendMessage}
						/>
						<MessageList tab="project" />
						<MessageInput tab="project" />
					</TabsContent>
					<TabsContent value="general" className="flex-1 flex flex-col">
						<SmartSuggestions 
							activeTab="general"
							currentSection={currentSection}
							userRole="admin" // TODO: Get from context
							onSuggestionClick={sendMessage}
						/>
						<MessageList tab="general" />
						<MessageInput tab="general" />
					</TabsContent>
				</Tabs>
				{showHistory && <ChatHistory />}
			</div>
			
			{/* Settings Panel */}
			<ChatSettings isOpen={showSettings} onClose={() => setShowSettings(false)} />
		</div>
	);
}

export default ChatWindow;

function ChatHistory() {
	const messages = useChat((s) => s.messages);
	const sessions = useChat((s) => s.sessionHistory);
	return (
		<div className="border-t bg-slate-50 max-h-48 overflow-y-auto p-2 text-xs text-slate-700">
			{sessions.length === 0 && messages.length === 0 && <div className="text-slate-400">No history yet.</div>}
			{sessions.map((session, idx) => (
				<div key={`session-${idx}`} className="mb-2">
					<div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Session {idx + 1}</div>
					{session.map((m) => (
						<div key={m.id} className="py-0.5">
							<span className="uppercase tracking-wide mr-2 text-[10px] text-slate-500">{m.tab} • {m.role}</span>
							<span className="whitespace-pre-wrap">{m.text}</span>
						</div>
					))}
				</div>
			))}
			{messages.length > 0 && (
				<>
					<div className="text-[10px] uppercase tracking-wider text-slate-400 mt-1 mb-1">Current Session</div>
					{messages.map((m) => (
				<div key={m.id} className="py-1">
					<span className="uppercase tracking-wide mr-2 text-[10px] text-slate-500">{m.tab} • {m.role}</span>
					<span className="whitespace-pre-wrap">{m.text}</span>
				</div>
					))}
				</>
			)}
		</div>
	);
}


