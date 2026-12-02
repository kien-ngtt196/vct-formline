from urllib.parse import parse_qs

from fastapi import FastAPI, Request, Response

from src.web.app import RESPONSE_HEADERS, cache_control_for, get_response


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.api_route("/{path:path}", methods=["GET", "HEAD"])
def serve(request: Request):
    query = parse_qs(request.scope["query_string"].decode("latin-1"))
    status, body, content_type = get_response(request.url.path, query)
    headers = {
        **RESPONSE_HEADERS,
        "Content-Type": content_type,
        "Cache-Control": cache_control_for(request.url.path, query, status),
    }
    if request.method == "HEAD":
        headers["Content-Length"] = str(len(body))
        return Response(content=b"", status_code=status, headers=headers)
    return Response(content=body, status_code=status, headers=headers)
