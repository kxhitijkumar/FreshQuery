import json
import httpx
import asyncio
from datetime import datetime
import os
from bs4 import BeautifulSoup
from crawl4ai import AsyncWebCrawler, CrawlerRunConfig, CacheMode
from sentence_transformers import SentenceTransformer
import faiss
import numpy as np

# Runtime configuration shared with backend metadata endpoints.
WHOOGLE_BASE_URL = os.getenv("WHOOGLE_BASE_URL", "http://localhost:5000")
WHOOGLE_SEARCH_URL = os.getenv("WHOOGLE_SEARCH_URL", f"{WHOOGLE_BASE_URL}/search")
OLLAMA_API_URL = os.getenv("OLLAMA_API_URL", "http://localhost:11434/api/generate")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:latest")
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
MAX_SEARCH_RESULTS = int(os.getenv("MAX_SEARCH_RESULTS", "5"))
RETRIEVAL_TOP_K = int(os.getenv("RETRIEVAL_TOP_K", "5"))
CHUNK_STEP = int(os.getenv("CHUNK_STEP", "450"))
CHUNK_SIZE = int(os.getenv("CHUNK_SIZE", "500"))
MIN_CHUNK_LENGTH = int(os.getenv("MIN_CHUNK_LENGTH", "100"))

# Pre-load embedding model
embed_model = SentenceTransformer(EMBEDDING_MODEL_NAME)

class FreshQueryRAG:
    def __init__(self):
        self.whoogle_url = WHOOGLE_SEARCH_URL
        self.headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        }

    async def search_web(self, query):
        """Phase 6.1: Search with Natural Ranking Priority"""
        params = {'q': query, 'format': 'json'}
        try:
            async with httpx.AsyncClient(headers=self.headers, timeout=20.0) as client:
                response = await client.get(self.whoogle_url, params=params)
                
                urls = []
                if response.status_code == 200 and "application/json" in response.headers.get("Content-Type", ""):
                    data = response.json()
                    results = data.get('results', data if isinstance(data, list) else [])
                    # Whoogle usually returns results in order of relevance/recency
                    urls = [r.get('url') or r.get('href') for r in results if r.get('url') or r.get('href')]
                else:
                    soup = BeautifulSoup(response.text, 'html.parser')
                    for a in soup.find_all('a', href=True):
                        u = a['href']
                        if u.startswith('http') and 'google' not in u and 'whoogle' not in u:
                            urls.append(u)

                # Remove duplicates while preserving the search engine's original order
                seen = set()
                ordered_urls = [x for x in urls if not (x in seen or seen.add(x))]
                
                # We take the top N, assuming the search engine has already
                # prioritized the most recent/relevant ones.
                return [u for u in ordered_urls if u.startswith('http')][:MAX_SEARCH_RESULTS]
        except Exception as e:
            print(f"Search Error: {e}")
            return []

    async def crawl_pages(self, urls):
        """Phase 6.2: Parallel Live Crawling"""
        config = CrawlerRunConfig(cache_mode=CacheMode.BYPASS)
        async with AsyncWebCrawler() as crawler:
            results = await crawler.arun_many(urls=urls, config=config)
            # Store data with their rank (original search position) to help LLM weigh priority
            return [{"url": r.url, "content": r.markdown.raw_markdown, "rank": i+1} 
                    for i, r in enumerate(results) if r.success and r.markdown]

    def process_and_index(self, web_data):
        """Phase 6.3 & 6.4: Indexing with Rank and Source Metadata"""
        chunks, metadata = [], []
        for entry in web_data:
            content, url, rank = entry['content'], entry['url'], entry['rank']
            for i in range(0, len(content), CHUNK_STEP):
                chunk = content[i:i + CHUNK_SIZE].strip()
                if len(chunk) > MIN_CHUNK_LENGTH:
                    # Explicitly tag each chunk with Search Rank and Source
                    # This allows the LLM to judge "Prominence" by search position
                    tagged_chunk = f"[Search Rank: #{rank} | Source: {url}]\n{chunk}"
                    chunks.append(tagged_chunk)
                    metadata.append({"url": url, "rank": rank})

        if not chunks: return None, None, []

        embeddings = embed_model.encode(chunks)
        index = faiss.IndexFlatL2(embeddings.shape[1])
        index.add(np.array(embeddings).astype('float32'))
        return index, chunks, metadata

    def build_generation_prompt(self, query, index, chunks, metadata):
        """Phase 6.5: Temporal Audit and Majority Consensus Generation"""
        now = datetime.now()
        current_time_str = now.strftime("%A, %B %d, %Y")

        query_vec = embed_model.encode([query])
        # Retrieve top K chunks to give the LLM enough broad data for consensus checking.
        _distances, I = index.search(np.array(query_vec).astype('float32'), k=RETRIEVAL_TOP_K)
        
        context_parts = [chunks[i] for i in I[0] if i != -1]
        context_text = "\n\n---\n\n".join(context_parts)
        unique_sources = list(set([metadata[i]['url'] for i in I[0] if i != -1]))

        # ENHANCED CONSENSUS & TEMPORAL PROMPT
        prompt = f"""[INST] You are FreshQuery, a real-time factual verification assistant.

    Return ONLY valid JSON with exactly these keys:
    {{"final_answer": "...", "explanation": "..."}}

    FIELD RULES:
    - final_answer: a short, direct answer to the user's question.
    - explanation: 2-4 sentences explaining why that answer is correct based on the snippets.
    - explanation must mention the evidence pattern used, such as agreement across sources, search rank, or recency.
    - Do not repeat the final_answer verbatim in the explanation.
    - Do not add markdown, code fences, or any extra keys.
        
CURRENT SYSTEM DATE: {current_time_str}

YOUR TASK:
Answer the user's question by synthesizing the provided web snippets. You must handle conflicting information using the protocol below.

CONSENSUS & RECENCY PROTOCOL:
1. TEMPORAL AUDIT: Scan snippets for publication dates or relative time markers (e.g., "2 hours ago"). Information explicitly timestamped closer to {current_time_str} takes absolute precedence.
2. SEARCH RANK PRIORITY: If no dates are found, snippets with a lower 'Search Rank' (e.g., Rank #1, #2) are considered more prominent/recent as per search engine sorting.
3. MAJORITY VOTE: If snippets provide conflicting facts (like numbers, names, or events), the version supported by the majority of unique sources is the one you must report.
4. TRANSPARENCY: If a conflict is significant and cannot be resolved (e.g., 2 sources say 'X' and 2 sources say 'Y'), briefly mention the discrepancy.

WEB SNIPPETS:
{context_text}

USER QUESTION: {query}
[/INST]"""

        return prompt, unique_sources

    def build_fallback_explanation(self, query, sources):
        if not sources:
            return "The answer was generated from the live retrieval pipeline, but no citation sources were retained for a deeper breakdown."

        source_preview = ", ".join(sources[:3])
        return (
            f"This answer was selected from the most relevant live sources for '{query}', "
            f"with consensus and search-rank priority used to resolve conflicts. "
            f"The response was grounded in: {source_preview}."
        )

    def parse_structured_answer(self, response_text):
        raw_text = (response_text or "").strip()
        if not raw_text:
            return {"final_answer": "", "explanation": ""}

        parsed = None
        try:
            parsed = json.loads(raw_text)
        except json.JSONDecodeError:
            start = raw_text.find("{")
            end = raw_text.rfind("}")
            if start != -1 and end != -1 and end > start:
                try:
                    parsed = json.loads(raw_text[start:end + 1])
                except json.JSONDecodeError:
                    parsed = None

        if isinstance(parsed, dict):
            final_answer = str(parsed.get("final_answer") or parsed.get("answer") or "").strip()
            explanation = str(parsed.get("explanation") or parsed.get("reasoning") or "").strip()
            if final_answer or explanation:
                return {
                    "final_answer": final_answer or raw_text,
                    "explanation": explanation,
                }

        return {
            "final_answer": raw_text,
            "explanation": "",
        }

    async def generate_answer(self, query, index, chunks, metadata):
        prompt, unique_sources = self.build_generation_prompt(query, index, chunks, metadata)
        
        try:
            async with httpx.AsyncClient(timeout=None) as client:
                response = await client.post(
                    OLLAMA_API_URL,
                    json={
                        "model": OLLAMA_MODEL,
                        "prompt": prompt,
                        "stream": False,
                        "format": "json",
                        "options": {
                            "temperature": 0.0,
                            "num_ctx": 2048,
                        },
                    },
                )
                response.raise_for_status()
                data = response.json()
                parsed = self.parse_structured_answer(data.get("response", ""))
                explanation = parsed["explanation"] or self.build_fallback_explanation(query, unique_sources)
                return {
                    "final_answer": parsed["final_answer"],
                    "explanation": explanation,
                    "sources": unique_sources,
                    "raw_response": data.get("response", ""),
                }
        except Exception as e:
            return {
                "final_answer": f"LLM Generation Error: {e}",
                "explanation": self.build_fallback_explanation(query, unique_sources),
                "sources": unique_sources,
                "raw_response": "",
            }

    async def stream_answer(self, query, index, chunks, metadata):
        prompt, unique_sources = self.build_generation_prompt(query, index, chunks, metadata)

        try:
            async with httpx.AsyncClient(timeout=None) as client:
                async with client.stream(
                    "POST",
                    OLLAMA_API_URL,
                    json={
                        "model": OLLAMA_MODEL,
                        "prompt": prompt,
                        "stream": True,
                        "options": {
                            "temperature": 0.0,
                            "num_ctx": 2048,
                        },
                    },
                ) as response:
                    response.raise_for_status()
                    async for line in response.aiter_lines():
                        if not line:
                            continue
                        try:
                            payload = json.loads(line)
                        except json.JSONDecodeError:
                            continue

                        chunk = payload.get("response", "")
                        if chunk:
                            yield {"type": "token", "delta": chunk}

            yield {"type": "done", "sources": unique_sources}
        except Exception as e:
            yield {"type": "error", "message": f"LLM Generation Error: {e}", "sources": unique_sources}


async def prepare_rag_pipeline(query):
    rag = FreshQueryRAG()

    urls = await rag.search_web(query)
    if not urls:
        return rag, None, None, None, "I couldn't find any relevant web links."

    web_data = await rag.crawl_pages(urls)
    if not web_data:
        return rag, None, None, None, "I found links but was unable to read their current content."

    index, chunks, metadata = rag.process_and_index(web_data)
    if not index:
        return rag, None, None, None, "No usable text was extracted from the live results."

    return rag, index, chunks, metadata, None

async def run_rag_pipeline(query):
    """Orchestrator for the RAG Flow"""
    rag, index, chunks, metadata, error_answer = await prepare_rag_pipeline(query)
    if error_answer:
        return {
            "final_answer": error_answer,
            "explanation": "",
            "sources": [],
            "raw_response": "",
        }

    # 4. Generate with Consensus Protocol
    return await rag.generate_answer(query, index, chunks, metadata)