import { useState, useEffect, useRef } from "react";
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "../ui/button";

interface VoiceInputProps {
	onTranscript: (text: string) => void;
	onError: (error: string) => void;
	isEnabled: boolean;
	onToggle: () => void;
}

export function VoiceInput({ onTranscript, onError, isEnabled, onToggle }: VoiceInputProps) {
	const [isListening, setIsListening] = useState(false);
	const [isSupported, setIsSupported] = useState(false);
	const [transcript, setTranscript] = useState("");
	const [isProcessing, setIsProcessing] = useState(false);
	const recognitionRef = useRef<SpeechRecognition | null>(null);

	useEffect(() => {
		// Check for speech recognition support
		const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
		if (SpeechRecognition) {
			setIsSupported(true);
			recognitionRef.current = new SpeechRecognition();
			setupRecognition();
		} else {
			setIsSupported(false);
			onError("Speech recognition is not supported in this browser");
		}
	}, []);

	const setupRecognition = () => {
		if (!recognitionRef.current) return;

		const recognition = recognitionRef.current;
		
		// Configure recognition
		recognition.continuous = false;
		recognition.interimResults = true;
		recognition.lang = 'en-US';
		recognition.maxAlternatives = 1;

		// Handle results
		recognition.onresult = (event) => {
			let finalTranscript = '';
			let interimTranscript = '';

			for (let i = event.resultIndex; i < event.results.length; i++) {
				const transcript = event.results[i][0].transcript;
				if (event.results[i].isFinal) {
					finalTranscript += transcript;
				} else {
					interimTranscript += transcript;
				}
			}

			setTranscript(interimTranscript);
			
			if (finalTranscript) {
				setIsProcessing(true);
				setTimeout(() => {
					onTranscript(finalTranscript);
					setTranscript("");
					setIsProcessing(false);
					setIsListening(false);
				}, 500);
			}
		};

		// Handle errors
		recognition.onerror = (event) => {
			console.error('Speech recognition error:', event.error);
			setIsListening(false);
			setTranscript("");
			
			switch (event.error) {
				case 'no-speech':
					onError("No speech detected. Please try again.");
					break;
				case 'audio-capture':
					onError("Microphone not accessible. Please check permissions.");
					break;
				case 'not-allowed':
					onError("Microphone access denied. Please enable microphone permissions.");
					break;
				case 'network':
					onError("Network error. Please check your connection.");
					break;
				default:
					onError(`Speech recognition error: ${event.error}`);
			}
		};

		// Handle end
		recognition.onend = () => {
			setIsListening(false);
		};
	};

	const startListening = () => {
		if (!recognitionRef.current || isListening) return;
		
		setTranscript("");
		setIsListening(true);
		recognitionRef.current.start();
	};

	const stopListening = () => {
		if (!recognitionRef.current || !isListening) return;
		
		recognitionRef.current.stop();
		setIsListening(false);
	};

	const handleToggle = () => {
		if (!isSupported) {
			onError("Voice input is not supported in this browser");
			return;
		}

		if (isListening) {
			stopListening();
		} else {
			startListening();
		}
		onToggle();
	};

	if (!isSupported) {
		return null;
	}

	return (
		<div className="relative">
			{/* Voice input button */}
			<Button
				variant="ghost"
				size="sm"
				onClick={handleToggle}
				className={`h-8 w-8 p-0 transition-all duration-200 ${
					isListening 
						? 'text-red-500 hover:text-red-600 bg-red-50' 
						: isEnabled
						? 'text-green-600 hover:text-green-700 bg-green-50'
						: 'text-slate-500 hover:text-slate-700'
				}`}
			>
				{isListening ? <MicOff size={16} /> : <Mic size={16} />}
			</Button>

			{/* Voice input overlay */}
			<AnimatePresence>
				{isListening && (
					<motion.div
						initial={{ opacity: 0, scale: 0.8 }}
						animate={{ opacity: 1, scale: 1 }}
						exit={{ opacity: 0, scale: 0.8 }}
						className="absolute bottom-full right-0 mb-2 p-3 bg-white rounded-lg shadow-lg border border-slate-200 min-w-[200px]"
					>
						<div className="flex items-center space-x-2 mb-2">
							<div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
							<span className="text-sm font-medium text-slate-700">Listening...</span>
						</div>
						
						{transcript && (
							<div className="text-sm text-slate-600 bg-slate-50 rounded p-2 mb-2">
								{transcript}
							</div>
						)}
						
						<div className="flex items-center justify-between">
							<Button
								variant="ghost"
								size="sm"
								onClick={stopListening}
								className="text-xs"
							>
								Stop
							</Button>
							<div className="flex items-center space-x-1">
								<Volume2 size={12} className="text-slate-500" />
								<div className="w-16 h-1 bg-slate-200 rounded-full overflow-hidden">
									<motion.div
										className="h-full bg-green-500"
										animate={{ width: ["0%", "100%", "0%"] }}
										transition={{ duration: 1.5, repeat: Infinity }}
									/>
								</div>
							</div>
						</div>
					</motion.div>
				)}
			</AnimatePresence>

			{/* Processing indicator */}
			<AnimatePresence>
				{isProcessing && (
					<motion.div
						initial={{ opacity: 0, y: 10 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -10 }}
						className="absolute bottom-full right-0 mb-2 p-2 bg-blue-50 rounded-lg shadow-sm border border-blue-200"
					>
						<div className="flex items-center space-x-2">
							<div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
							<span className="text-xs text-blue-700">Processing...</span>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

// Extend Window interface for speech recognition
declare global {
	interface Window {
		SpeechRecognition: typeof SpeechRecognition;
		webkitSpeechRecognition: typeof SpeechRecognition;
	}
}
