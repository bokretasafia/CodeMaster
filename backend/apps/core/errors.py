from rest_framework.response import Response
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Uniform error body: {"message": str, "errors": {field: [..]}}  (frontend relies on this)."""
    response = exception_handler(exc, context)
    if response is None:
        return None
    data = response.data
    if isinstance(data, dict) and "detail" in data and len(data) == 1:
        return Response({"message": str(data["detail"]), "errors": {}}, status=response.status_code)
    if isinstance(data, dict):
        errors = {k: (v if isinstance(v, list) else [v]) for k, v in data.items()}
        flat = [str(i) for v in errors.values() for i in v]
        msg = (errors.get("non_field_errors") or [None])[0] or (flat[0] if flat else "Invalid request")
        return Response({"message": str(msg), "errors": errors}, status=response.status_code)
    if isinstance(data, list):
        return Response({"message": str(data[0]) if data else "Invalid request", "errors": {}}, status=response.status_code)
    return response
