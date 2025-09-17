import { SearchResponse } from "../../types/chat";
import { searchApi } from "../../services/searchApi";

export async function handleSearch(query: string): Promise<SearchResponse> {
	return searchApi.searchWeb(query);
}





