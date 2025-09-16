import { useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { useChat } from "../../hooks/useChat";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import { History } from "lucide-react";
import { useState } from "react";

interface Props {
	onClose?: () => void;
}

export function ChatWindow({ onClose }: Props) {
	const { activeTab, setActiveTab } = useChat((s) => ({ activeTab: s.activeTab, setActiveTab: s.setActiveTab }));
	const [showHistory, setShowHistory] = useState(false);

	return (
		<div className="rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(8,112,184,0.2)] bg-white border border-slate-200">
			<div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b">
				<div className="font-semibold text-slate-700">
					<span className="text-blue-800">Engage</span>365 Assistant
				</div>
				{onClose && (
					<button className="text-slate-500 hover:text-slate-700" onClick={onClose} aria-label="Close">
						✕
					</button>
				)}
			</div>
			<div className="w-full h-[520px] flex flex-col">
				<Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="flex-1 flex flex-col">
					<TabsList className="grid grid-cols-3 bg-slate-100">
						<TabsTrigger value="project">Project Assistant</TabsTrigger>
						<TabsTrigger value="general">General Assistant</TabsTrigger>
						<button className="text-xs text-slate-600 hover:text-slate-800 px-2" onClick={() => setShowHistory((v) => !v)}>
							<span className="inline-flex items-center gap-1"><History size={14} /> History</span>
						</button>
					</TabsList>
					<TabsContent value="project" className="flex-1 flex flex-col">
						<MessageList tab="project" />
						<MessageInput tab="project" />
					</TabsContent>
					<TabsContent value="general" className="flex-1 flex flex-col">
						<MessageList tab="general" />
						<MessageInput tab="general" />
					</TabsContent>
				</Tabs>
				{showHistory && <ChatHistory />}
			</div>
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


