"""Pagination utility for a list-based data store."""

from typing import Any


def get_page(items: list[Any], page: int, per_page: int = 10) -> dict:
    """Return a page of items with metadata.

    Args:
        items: Full list of items
        page: Page number (1-indexed)
        per_page: Items per page

    Returns:
        Dict with 'items', 'page', 'per_page', 'total', 'total_pages'
    """
    if page < 1:
        page = 1

    total = len(items)
    total_pages = (total + per_page - 1) // per_page

    # BUG: off-by-one in start calculation
    # Should be: start = (page - 1) * per_page
    # But this causes overlap between pages and missing last item
    start = (page - 1) * per_page - (1 if page > 1 else 0)  # BUG
    end = start + per_page

    page_items = items[start:end]

    return {
        'items': page_items,
        'page': page,
        'per_page': per_page,
        'total': total,
        'total_pages': total_pages,
        'has_next': page < total_pages,
        'has_prev': page > 1,
    }


def get_all_paginated(items: list[Any], per_page: int = 10) -> list[list[Any]]:
    """Get all pages as a list of item lists."""
    pages = []
    total_pages = (len(items) + per_page - 1) // per_page
    for p in range(1, total_pages + 1):
        result = get_page(items, p, per_page)
        pages.append(result['items'])
    return pages
