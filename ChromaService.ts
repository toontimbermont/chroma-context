export interface ChromaResult {
	id: string;
	document: string;
	metadata: {
		path: string;
		filename: string;
		chunk_type: string;
		last_modified: number;
		folder: string;
		chunk_index: number;
	};
	distance: number;
}

export class ChromaService {
	private baseUrl: string;
	private host: string;
	private port: string;
	private ssl: boolean;

	constructor(host: string = 'localhost', port: string = '8087', ssl: boolean = false, collectionName: string = 'notes') {
		this.host = host;
		this.port = port;
		this.ssl = ssl;
		
		// Construct the full URL path for the HTTP wrapper
		const protocol = ssl ? 'https' : 'http';
		this.baseUrl = `${protocol}://${host}:${port}`;
	}

	async testConnection(): Promise<boolean> {
		try {
			console.log(`Testing connection to HTTP wrapper at ${this.host}:${this.port} (SSL: ${this.ssl})...`);
			
			const response = await fetch(`${this.baseUrl}/health`);
			if (response.ok) {
				console.log('HTTP wrapper connection successful');
				return true;
			} else {
				console.error('HTTP wrapper health check failed:', response.status, response.statusText);
				return false;
			}
		} catch (error) {
			console.error('HTTP wrapper connection test failed:', error);
			console.error('Error details:', error.message, error.stack);
			return false;
		}
	}

	async queryCollection(queryTexts: string[], nResults: number = 5): Promise<ChromaResult[]> {
		try {
			console.log('Sending full note content to backend');
			
			// Since extractTextFromNote now returns the full content as a single string,
			// we can use the first (and only) element directly
			const content = queryTexts[0];
			
			// Use the HTTP wrapper's /similarity endpoint
			const response = await fetch(`${this.baseUrl}/similarity`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
				},
				body: JSON.stringify({
					content: content,
					limit: nResults
				})
			});

			if (!response.ok) {
				throw new Error(`Similarity query failed: ${response.status} ${response.statusText}`);
			}

			const results = await response.json();
			console.log('Similarity results:', results);

			// Adapt the HTTP wrapper response format to ChromaResult format
			const adaptedResults: ChromaResult[] = results.results.map((result: any) => ({
				id: result.id,
				document: result.content,
				metadata: {
					path: result.metadata.path,
					filename: result.metadata.filename,
					chunk_type: result.metadata.chunk_type,
					last_modified: 0, // Not provided by HTTP wrapper
					folder: result.metadata.folder,
					chunk_index: 0 // Not provided by HTTP wrapper
				},
				distance: result.distance
			}));

			return adaptedResults;
		} catch (error) {
			console.error('Error querying similarity endpoint:', error);
			throw error;
		}
	}

	extractTextFromNote(content: string): string[] {
		console.log('Original note content length:', content.length);
		console.log('Sending full content to backend for processing');
		
		return [content.trim()];
	}
}