import { useState } from "react";
import { Send } from "lucide-react";
import { useChat } from "../../hooks/useChat";
import { ChatTab } from "../../types/chat";

interface Props {
	tab: ChatTab;
}

export function MessageInput({ tab }: Props) {
	const [text, setText] = useState("");
	const sendMessage = useChat((s) => s.sendMessage);
	const activeTab = useChat((s) => s.activeTab);

	async function onSend() {
		if (!text.trim()) return;
		await sendMessage(text.trim());
		setText("");
	}

	return (
		<div className="border-t bg-white p-2">
			<div className="flex gap-2">
				<input
					value={activeTab === tab ? text : ""}
					onChange={(e) => setText(e.target.value)}
					placeholder="Type a message..."
					className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
					onKeyDown={(e) => {
						if (e.key === "Enter" && !e.shiftKey) {
							e.preventDefault();
							onSend();
						}
					}}
				/>
				<button
					onClick={onSend}
					className="px-3 py-2 bg-blue-800 text-white rounded-lg hover:bg-blue-700 transition-colors"
				>
					<Send size={16} />
				</button>
			</div>
		</div>
	);
}

export default MessageInput;





