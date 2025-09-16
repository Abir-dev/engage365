import { useEffect, useMemo, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { ChatWindow } from "./ChatWindow";
import { useChat } from "../../hooks/useChat";
import { useNavigationDetection } from "../../hooks/useNavigation";

export function ChatWidget() {
	const [open, setOpen] = useState(false);
	const setCurrentSection = useChat((s) => s.setCurrentSection);
	const startNewSession = useChat((s) => s.startNewSession);

	useNavigationDetection(setCurrentSection);

	useEffect(() => {
		// optional: open with keyboard shortcut
		function onKey(e: KeyboardEvent) {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				setOpen((v) => !v);
			}
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	// When opening the widget, begin a fresh chat session
	useEffect(() => {
		if (open) startNewSession();
		else startNewSession(); // push current session to history on close
	}, [open, startNewSession]);

	return (
		<>
			<div className="fixed bottom-4 right-4 z-50">
				<button
					onClick={() => setOpen((v) => !v)}
					className="h-12 w-12 rounded-full bg-blue-800 text-white shadow-lg flex items-center justify-center hover:bg-blue-700 transition-colors"
					aria-label={open ? "Close chat" : "Open chat"}
				>
					{open ? <X size={22} /> : <MessageCircle size={24} />}
				</button>
			</div>

			<AnimatePresence>
				{open && (
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: 20 }}
						transition={{ type: "spring", stiffness: 300, damping: 24 }}
						className="fixed bottom-20 right-4 z-50 w-[90vw] max-w-md"
					>
						<ChatWindow onClose={() => setOpen(false)} />
					</motion.div>
				)}
			</AnimatePresence>

		</>
	);
}

export default ChatWidget;


