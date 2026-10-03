"""uniden-api: a thin client for the uniden-api HTTP service.

The operations are generated from the service's OpenAPI document (docs/openapi.json) into
`_routes.py`; `Client` adds the transport, `events()` and a few conveniences.
"""
from ._routes import ROUTES
from .client import VERSION as __version__
from .client import APIError, Client

__all__ = ["APIError", "Client", "ROUTES", "__version__"]
