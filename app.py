from datetime import datetime, timezone
import json
import httpx
from fastapi import FastAPI, Query
from fastapi.responses import StreamingResponse
from rag import (
    prepare_rag_pipeline,
    run_rag_pipeline,
    WHOOGLE_BASE_URL,
    OLLAMA_MODEL,
    EMBEDDING_MODEL_NAME,
    MAX_SEARCH_RESULTS,
    RETRIEVAL_TOP_K,
)
import uvicorn

app = FastAPI()

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


async def check_service_status(url: str) -> str:
    try:
        async with httpx.AsyncClient(timeout=2.5, follow_redirects=True) as client:
            response = await client.get(url)
            return "online" if response.status_code < 500 else "offline"
    except Exception:
        return "offline"


@app.get("/system")
async def system_metadata():
    whoogle_status = await check_service_status(WHOOGLE_BASE_URL)
    return {
        "services": {
            "backend_api": "online",
            "whoogle_search": whoogle_status,
        },
        "configuration": {
            "model": OLLAMA_MODEL,
            "embedding_model": EMBEDDING_MODEL_NAME,
            "memory": "ephemeral",
            "policy": "majority-consensus",
            "arch": "local-first",
            "max_search_results": MAX_SEARCH_RESULTS,
            "retrieval_top_k": RETRIEVAL_TOP_K,
        },
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

@app.get("/ask")
async def ask(query: str = Query(...)):
    result = await run_rag_pipeline(query)
    return {
        "answer": result.get("final_answer", ""),
        "final_answer": result.get("final_answer", ""),
        "explanation": result.get("explanation", ""),
        "sources": result.get("sources", []),
    }


def _format_sse(event_type: str, payload: dict) -> str:
    return f"event: {event_type}\ndata: {json.dumps(payload)}\n\n"


@app.get("/ask/stream")
async def ask_stream(query: str = Query(...)):
    rag, index, chunks, metadata, error_answer = await prepare_rag_pipeline(query)

    async def event_stream():
        if error_answer:
            yield _format_sse("error", {"message": error_answer})
            return

        answer_parts = []
        async for event in rag.stream_answer(query, index, chunks, metadata):
            if event["type"] == "token":
                answer_parts.append(event["delta"])
                yield _format_sse("token", {"delta": event["delta"]})
            elif event["type"] == "done":
                yield _format_sse("done", {"answer": "".join(answer_parts), "sources": event.get("sources", [])})
            elif event["type"] == "error":
                yield _format_sse("error", {"message": event.get("message", "Unknown streaming error."), "sources": event.get("sources", [])})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)