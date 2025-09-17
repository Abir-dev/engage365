import { useCallback, useState } from "react";
import { SearchResponse } from "../types/chat";
import { searchApi } from "../services/searchApi";

export function useSearch() {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | undefined>(undefined);
	const [data, setData] = useState<SearchResponse | undefined>(undefined);

	const run = useCallback(async (query: string) => {
		setLoading(true);
		setError(undefined);
		try {
			const res = await searchApi.searchWeb(query);
			setData(res);
		} catch (e) {
			setError("Search failed");
		} finally {
			setLoading(false);
		}
	}, []);

	return { loading, error, data, run };
}





