from fastapi.responses import JSONResponse


def api_error(code: str, message: str, status_code: int = 400, details: dict | None = None):
    return JSONResponse(
        status_code=status_code,
        content={
            "ok": False,
            "error": {
                "code": code,
                "message": message,
                "details": details or {},
            },
        },
    )
