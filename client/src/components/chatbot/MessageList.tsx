import { useEffect, useRef } from "react";
import { useChat } from "../../hooks/useChat";
import { ChatMessage, ChatTab } from "../../types/chat";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, User, Sparkles } from "lucide-react";

interface Props {
	tab: ChatTab;
}

export function MessageList({ tab }: Props) {
	const messages = useChat((s) => s.messages.filter((m) => m.tab === tab));
	const typing = useChat((s) => s.typing);
	const ref = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior: "smooth" });
	}, [messages.length, typing.isTyping]);

	return (
		<div ref={ref} className="flex-1 overflow-y-auto p-3 space-y-3 bg-gradient-to-b from-white to-slate-50">
			<AnimatePresence>
				{messages.map((m, index) => (
					<motion.div
						key={m.id}
						initial={{ opacity: 0, y: 20, scale: 0.95 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -20, scale: 0.95 }}
						transition={{ duration: 0.3, delay: index * 0.1 }}
						className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
					>
						<div className={`flex items-start space-x-2 max-w-[85%] ${m.role === "user" ? "flex-row-reverse space-x-reverse" : ""}`}>
							{/* Avatar */}
							<div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
								m.role === "user" 
									? "bg-gradient-to-br from-blue-500 to-blue-600" 
									: "bg-gradient-to-br from-purple-500 to-indigo-600"
							}`}>
								{m.role === "user" ? <User size={16} className="text-white" /> : <Bot size={16} className="text-white" />}
							</div>
							
							{/* Message bubble */}
							<div
								className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap shadow-lg ${
									m.role === "user"
										? "bg-gradient-to-br from-blue-600 to-blue-700 text-white"
										: "bg-white text-slate-800 border border-slate-200"
								}`}
							>
								<div className="flex items-center space-x-2 mb-1">
									<span className="text-xs font-medium opacity-70">
										{m.role === "user" ? "You" : "AI Assistant"}
									</span>
									{m.role === "assistant" && (
										<Sparkles size={12} className="text-purple-500" />
									)}
								</div>
								<div>{m.text}</div>
								<div className="text-xs opacity-60 mt-2">
									{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
								</div>
							</div>
						</div>
					</motion.div>
				))}
			</AnimatePresence>
			
			{typing.isTyping && (
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					className="flex justify-start"
				>
					<div className="flex items-start space-x-2">
						<div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
							<Bot size={16} className="text-white" />
						</div>
						<div className="bg-white text-slate-800 rounded-2xl px-4 py-3 text-sm shadow-lg border border-slate-200">
							<div className="flex items-center space-x-2 mb-1">
								<span className="text-xs font-medium opacity-70">AI Assistant</span>
								<Sparkles size={12} className="text-purple-500" />
							</div>
							<div className="flex items-center space-x-1">
								<span className="inline-flex gap-1">
									<span className="animate-bounce [animation-delay:-0.3s] w-2 h-2 bg-slate-400 rounded-full"></span>
									<span className="animate-bounce [animation-delay:-0.15s] w-2 h-2 bg-slate-400 rounded-full"></span>
									<span className="animate-bounce w-2 h-2 bg-slate-400 rounded-full"></span>
								</span>
								<span className="text-xs text-slate-500 ml-2">Thinking...</span>
							</div>
						</div>
					</div>
				</motion.div>
			)}
		</div>
	);
}

export default MessageList;





