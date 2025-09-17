import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Settings, X, Volume2, VolumeX, Moon, Sun, Palette, Languages } from "lucide-react";
import { Button } from "../ui/button";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Slider } from "../ui/slider";

interface ChatSettingsProps {
	isOpen: boolean;
	onClose: () => void;
}

export function ChatSettings({ isOpen, onClose }: ChatSettingsProps) {
	const [settings, setSettings] = useState({
		// Appearance
		theme: 'light',
		animations: true,
		compactMode: false,
		
		// Audio
		soundEnabled: true,
		voiceEnabled: true,
		volume: 70,
		
		// Language & Region
		language: 'en',
		timezone: 'UTC',
		dateFormat: 'MM/DD/YYYY',
		
		// Behavior
		autoSuggestions: true,
		smartReplies: true,
		typingIndicators: true,
		messageHistory: true,
		
		// Privacy
		analytics: true,
		personalization: true,
		dataRetention: '30'
	});

	const updateSetting = (key: string, value: any) => {
		setSettings(prev => ({ ...prev, [key]: value }));
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
					onClick={onClose}
				>
					<motion.div
						initial={{ opacity: 0, scale: 0.9, y: 20 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.9, y: 20 }}
						className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[80vh] overflow-hidden"
						onClick={(e) => e.stopPropagation()}
					>
						{/* Header */}
						<div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-50 to-purple-50">
							<div className="flex items-center space-x-2">
								<Settings size={20} className="text-blue-600" />
								<h2 className="text-lg font-semibold text-slate-800">Chat Settings</h2>
							</div>
							<Button
								variant="ghost"
								size="sm"
								onClick={onClose}
								className="h-8 w-8 p-0"
							>
								<X size={16} />
							</Button>
						</div>

						{/* Settings Content */}
						<div className="p-4 space-y-6 overflow-y-auto max-h-[60vh]">
							{/* Appearance */}
							<div className="space-y-3">
								<h3 className="text-sm font-semibold text-slate-700 flex items-center space-x-2">
									<Palette size={16} />
									<span>Appearance</span>
								</h3>
								
								<div className="space-y-3 pl-6">
									<div className="flex items-center justify-between">
										<Label htmlFor="theme" className="text-sm">Theme</Label>
										<Select value={settings.theme} onValueChange={(value) => updateSetting('theme', value)}>
											<SelectTrigger className="w-32">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="light">Light</SelectItem>
												<SelectItem value="dark">Dark</SelectItem>
												<SelectItem value="auto">Auto</SelectItem>
											</SelectContent>
										</Select>
									</div>

									<div className="flex items-center justify-between">
										<Label htmlFor="animations" className="text-sm">Animations</Label>
										<Switch
											id="animations"
											checked={settings.animations}
											onCheckedChange={(checked) => updateSetting('animations', checked)}
										/>
									</div>

									<div className="flex items-center justify-between">
										<Label htmlFor="compactMode" className="text-sm">Compact Mode</Label>
										<Switch
											id="compactMode"
											checked={settings.compactMode}
											onCheckedChange={(checked) => updateSetting('compactMode', checked)}
										/>
									</div>
								</div>
							</div>

							{/* Audio */}
							<div className="space-y-3">
								<h3 className="text-sm font-semibold text-slate-700 flex items-center space-x-2">
									<Volume2 size={16} />
									<span>Audio</span>
								</h3>
								
								<div className="space-y-3 pl-6">
									<div className="flex items-center justify-between">
										<Label htmlFor="soundEnabled" className="text-sm">Sound Effects</Label>
										<Switch
											id="soundEnabled"
											checked={settings.soundEnabled}
											onCheckedChange={(checked) => updateSetting('soundEnabled', checked)}
										/>
									</div>

									<div className="flex items-center justify-between">
										<Label htmlFor="voiceEnabled" className="text-sm">Voice Input</Label>
										<Switch
											id="voiceEnabled"
											checked={settings.voiceEnabled}
											onCheckedChange={(checked) => updateSetting('voiceEnabled', checked)}
										/>
									</div>

									<div className="space-y-2">
										<Label htmlFor="volume" className="text-sm">Volume</Label>
										<div className="flex items-center space-x-3">
											<VolumeX size={16} className="text-slate-400" />
											<Slider
												id="volume"
												value={[settings.volume]}
												onValueChange={([value]) => updateSetting('volume', value)}
												max={100}
												step={1}
												className="flex-1"
											/>
											<Volume2 size={16} className="text-slate-400" />
										</div>
									</div>
								</div>
							</div>

							{/* Language & Region */}
							<div className="space-y-3">
								<h3 className="text-sm font-semibold text-slate-700 flex items-center space-x-2">
									<Languages size={16} />
									<span>Language & Region</span>
								</h3>
								
								<div className="space-y-3 pl-6">
									<div className="flex items-center justify-between">
										<Label htmlFor="language" className="text-sm">Language</Label>
										<Select value={settings.language} onValueChange={(value) => updateSetting('language', value)}>
											<SelectTrigger className="w-32">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="en">English</SelectItem>
												<SelectItem value="es">Spanish</SelectItem>
												<SelectItem value="fr">French</SelectItem>
												<SelectItem value="de">German</SelectItem>
											</SelectContent>
										</Select>
									</div>

									<div className="flex items-center justify-between">
										<Label htmlFor="timezone" className="text-sm">Timezone</Label>
										<Select value={settings.timezone} onValueChange={(value) => updateSetting('timezone', value)}>
											<SelectTrigger className="w-32">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="UTC">UTC</SelectItem>
												<SelectItem value="EST">EST</SelectItem>
												<SelectItem value="PST">PST</SelectItem>
												<SelectItem value="GMT">GMT</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</div>
							</div>

							{/* Behavior */}
							<div className="space-y-3">
								<h3 className="text-sm font-semibold text-slate-700">Behavior</h3>
								
								<div className="space-y-3 pl-6">
									<div className="flex items-center justify-between">
										<Label htmlFor="autoSuggestions" className="text-sm">Auto Suggestions</Label>
										<Switch
											id="autoSuggestions"
											checked={settings.autoSuggestions}
											onCheckedChange={(checked) => updateSetting('autoSuggestions', checked)}
										/>
									</div>

									<div className="flex items-center justify-between">
										<Label htmlFor="smartReplies" className="text-sm">Smart Replies</Label>
										<Switch
											id="smartReplies"
											checked={settings.smartReplies}
											onCheckedChange={(checked) => updateSetting('smartReplies', checked)}
										/>
									</div>

									<div className="flex items-center justify-between">
										<Label htmlFor="typingIndicators" className="text-sm">Typing Indicators</Label>
										<Switch
											id="typingIndicators"
											checked={settings.typingIndicators}
											onCheckedChange={(checked) => updateSetting('typingIndicators', checked)}
										/>
									</div>
								</div>
							</div>

							{/* Privacy */}
							<div className="space-y-3">
								<h3 className="text-sm font-semibold text-slate-700">Privacy</h3>
								
								<div className="space-y-3 pl-6">
									<div className="flex items-center justify-between">
										<Label htmlFor="analytics" className="text-sm">Analytics</Label>
										<Switch
											id="analytics"
											checked={settings.analytics}
											onCheckedChange={(checked) => updateSetting('analytics', checked)}
										/>
									</div>

									<div className="flex items-center justify-between">
										<Label htmlFor="personalization" className="text-sm">Personalization</Label>
										<Switch
											id="personalization"
											checked={settings.personalization}
											onCheckedChange={(checked) => updateSetting('personalization', checked)}
										/>
									</div>
								</div>
							</div>
						</div>

						{/* Footer */}
						<div className="p-4 border-t bg-slate-50 flex justify-end space-x-2">
							<Button variant="outline" onClick={onClose}>
								Cancel
							</Button>
							<Button 
								onClick={() => {
									// Save settings logic here
									onClose();
								}}
								className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
							>
								Save Settings
							</Button>
						</div>
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>
	);
}
