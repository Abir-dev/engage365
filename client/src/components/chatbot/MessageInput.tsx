import { useState, useRef, useEffect } from "react";
import { Send, Paperclip, Smile, Mic, MicOff } from "lucide-react";
import { useChat } from "../../hooks/useChat";
import { ChatTab } from "../../types/chat";
import { Button } from "../ui/button";
import { motion } from "framer-motion";
import { VoiceInput } from "./VoiceInput";

interface Props {
	tab: ChatTab;
}

export function MessageInput({ tab }: Props) {
	const [text, setText] = useState("");
	const [isRecording, setIsRecording] = useState(false);
	const [isFocused, setIsFocused] = useState(false);
	const [voiceError, setVoiceError] = useState("");
	const textareaRef = useRef<HTMLTextAreaElement>(null);
	const sendMessage = useChat((s) => s.sendMessage);
	const activeTab = useChat((s) => s.activeTab);

	// Auto-resize textarea
	useEffect(() => {
		if (textareaRef.current) {
			textareaRef.current.style.height = 'auto';
			textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
		}
	}, [text]);

	async function onSend() {
		if (!text.trim()) return;
		await sendMessage(text.trim());
		setText("");
	}

	function handleKeyDown(e: React.KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			onSend();
		}
	}

	function handleVoiceTranscript(transcript: string) {
		setText(transcript);
		setVoiceError("");
	}

	function handleVoiceError(error: string) {
		setVoiceError(error);
	}

	function toggleVoiceInput() {
		setIsRecording(!isRecording);
		setVoiceError("");
	}

	return (
		<div className="p-3 border-t bg-gradient-to-r from-slate-50 to-blue-50">
			<div className="space-y-2">
				<div className={`relative flex items-end gap-2 p-2 rounded-xl border-2 transition-all duration-200 ${
					isFocused 
						? 'border-blue-500 bg-white shadow-lg' 
						: 'border-slate-200 bg-white hover:border-slate-300'
				}`}>
					{/* Attachment button */}
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="h-8 w-8 p-0 text-slate-500 hover:text-slate-700"
					>
						<Paperclip size={16} />
					</Button>

					{/* Text input */}
					<textarea
						ref={textareaRef}
						value={activeTab === tab ? text : ""}
						onChange={(e) => setText(e.target.value)}
						onKeyDown={handleKeyDown}
						onFocus={() => setIsFocused(true)}
						onBlur={() => setIsFocused(false)}
						placeholder={`Ask ${tab === "project" ? "about your CRM" : "anything"}...`}
						className="flex-1 resize-none border-0 outline-none text-sm bg-transparent placeholder-slate-500 max-h-32"
						rows={1}
					/>

					{/* Emoji button */}
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="h-8 w-8 p-0 text-slate-500 hover:text-slate-700"
					>
						<Smile size={16} />
					</Button>

					{/* Voice input component */}
					<VoiceInput
						onTranscript={handleVoiceTranscript}
						onError={handleVoiceError}
						isEnabled={isRecording}
						onToggle={toggleVoiceInput}
					/>

					{/* Send button */}
					<motion.div
						whileHover={{ scale: 1.05 }}
						whileTap={{ scale: 0.95 }}
					>
						<Button
							onClick={onSend}
							disabled={!text.trim()}
							className={`h-8 w-8 p-0 rounded-lg transition-all duration-200 ${
								text.trim()
									? 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg'
									: 'bg-slate-200 text-slate-400 cursor-not-allowed'
							}`}
						>
							<Send size={16} />
						</Button>
					</motion.div>
				</div>

				{/* Voice error indicator */}
				{voiceError && (
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						className="flex items-center space-x-2 text-sm text-red-600 bg-red-50 p-2 rounded-lg"
					>
						<div className="w-2 h-2 bg-red-500 rounded-full"></div>
						<span>{voiceError}</span>
					</motion.div>
				)}

				{/* Character count */}
				{text.length > 0 && (
					<div className="text-xs text-slate-500 text-right">
						{text.length}/1000
					</div>
				)}
			</div>
		</div>
	);
}

export default MessageInput;





