import { useEffect } from "react";
import { SECTION_ROUTES } from "../types/chat";

export function useNavigationDetection(onSectionChange: (section?: string) => void) {
	useEffect(() => {
		function detect() {
			const path = window.location.pathname.toLowerCase();
			const entry = Object.entries(SECTION_ROUTES).find(([, route]) => path.startsWith(route));
			onSectionChange(entry?.[0]);
		}
		detect();
		const interval = window.setInterval(detect, 1000);
		return () => window.clearInterval(interval);
	}, [onSectionChange]);
}

export function getNavigationCode(targetRoute: string): string {
	return `// Example navigation snippet for React Router
// import { useNavigate } from 'react-router-dom'
// const navigate = useNavigate()
// navigate('${targetRoute}')`;
}





