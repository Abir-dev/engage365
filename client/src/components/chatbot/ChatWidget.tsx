import { useEffect, useMemo, useState } from "react";
import { MessageCircle, X, Sparkles, Zap, Brain } from "lucide-react";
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
				<motion.button
					onClick={() => setOpen((v) => !v)}
					className="group relative h-14 w-14 rounded-full bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 text-white shadow-2xl flex items-center justify-center hover:from-blue-500 hover:via-purple-500 hover:to-indigo-600 transition-all duration-300 transform hover:scale-110"
					aria-label={open ? "Close chat" : "Open chat"}
					whileHover={{ scale: 1.1 }}
					whileTap={{ scale: 0.95 }}
					animate={{ 
						boxShadow: open ? "0 0 0 0 rgba(59, 130, 246, 0.7)" : "0 0 0 0 rgba(59, 130, 246, 0.4)",
					}}
					transition={{ 
						boxShadow: { duration: 2, repeat: Infinity, repeatType: "reverse" }
					}}
				>
					{/* Animated background glow */}
					<div className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 opacity-0 group-hover:opacity-20 transition-opacity duration-300 blur-xl" />
					
					{/* Icon with animation */}
					<motion.div
						animate={{ rotate: open ? 180 : 0 }}
						transition={{ duration: 0.3 }}
					>
						{open ? <X size={24} /> : <Brain size={24} />}
					</motion.div>
					
					{/* Notification dot */}
					{!open && (
						<motion.div
							className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full flex items-center justify-center"
							animate={{ scale: [1, 1.2, 1] }}
							transition={{ duration: 2, repeat: Infinity }}
						>
							<Sparkles size={8} className="text-white" />
						</motion.div>
					)}
				</motion.button>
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


