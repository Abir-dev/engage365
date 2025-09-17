import { useEffect, useRef } from "react";
import { useChat } from "../../hooks/useChat";
import { ChatMessage, ChatTab } from "../../types/chat";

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
		<div ref={ref} className="flex-1 overflow-y-auto p-3 space-y-3 bg-white">
			{messages.map((m) => (
				<div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
					<div
						className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap shadow ${
							m.role === "user"
								? "bg-blue-800 text-white"
								: "bg-slate-100 text-slate-800"
						}`}
					>
						{m.text}
					</div>
				</div>
			))}
			{typing.isTyping && (
				<div className="flex justify-start">
					<div className="bg-slate-100 text-slate-800 rounded-2xl px-3 py-2 text-sm shadow">
						<span className="inline-flex gap-1">
							<span className="animate-bounce [animation-delay:-0.3s]">•</span>
							<span className="animate-bounce [animation-delay:-0.15s]">•</span>
							<span className="animate-bounce">•</span>
						</span>
					</div>
				</div>
			)}
		</div>
	);
}

export default MessageList;





