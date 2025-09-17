import { useChat } from "../../hooks/useChat";

export function TabSwitcher() {
	const { activeTab, setActiveTab } = useChat((s) => ({ activeTab: s.activeTab, setActiveTab: s.setActiveTab }));

	return (
		<div className="flex p-1 bg-slate-100 rounded-lg gap-1">
			<button
				className={`flex-1 px-3 py-1.5 text-sm rounded-md ${activeTab === "project" ? "bg-white shadow" : "text-slate-600"}`}
				onClick={() => setActiveTab("project")}
			>
				Project
			</button>
			<button
				className={`flex-1 px-3 py-1.5 text-sm rounded-md ${activeTab === "general" ? "bg-white shadow" : "text-slate-600"}`}
				onClick={() => setActiveTab("general")}
			>
				General
			</button>
		</div>
	);
}

export default TabSwitcher;





