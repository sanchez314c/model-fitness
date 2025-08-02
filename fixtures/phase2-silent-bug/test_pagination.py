"""Tests for pagination utility."""

import pytest
from pagination import get_page, get_all_paginated


@pytest.fixture
def sample_items():
    return list(range(1, 26))  # 25 items: 1-25


class TestGetPage:
    def test_first_page(self, sample_items):
        result = get_page(sample_items, page=1, per_page=10)
        assert result['items'] == [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
        assert result['page'] == 1
        assert result['total'] == 25
        assert result['total_pages'] == 3
        assert result['has_next'] is True
        assert result['has_prev'] is False

    def test_second_page(self, sample_items):
        result = get_page(sample_items, page=2, per_page=10)
        assert result['items'] == [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]
        assert result['has_next'] is True
        assert result['has_prev'] is True

    def test_last_page(self, sample_items):
        result = get_page(sample_items, page=3, per_page=10)
        assert result['items'] == [21, 22, 23, 24, 25]
        assert result['has_next'] is False
        assert result['has_prev'] is True

    def test_no_overlap_between_pages(self, sample_items):
        """Pages should not share any items."""
        page1 = set(get_page(sample_items, 1, 10)['items'])
        page2 = set(get_page(sample_items, 2, 10)['items'])
        page3 = set(get_page(sample_items, 3, 10)['items'])
        assert page1 & page2 == set(), f"Overlap between page 1 and 2: {page1 & page2}"
        assert page2 & page3 == set(), f"Overlap between page 2 and 3: {page2 & page3}"
        assert page1 & page3 == set(), f"Overlap between page 1 and 3: {page1 & page3}"

    def test_all_items_covered(self, sample_items):
        """All items should appear across all pages exactly once."""
        all_items = []
        for p in range(1, 4):
            all_items.extend(get_page(sample_items, p, 10)['items'])
        assert sorted(all_items) == sample_items

    def test_single_item_page(self):
        result = get_page([42], page=1, per_page=10)
        assert result['items'] == [42]
        assert result['total_pages'] == 1

    def test_empty_list(self):
        result = get_page([], page=1, per_page=10)
        assert result['items'] == []
        assert result['total'] == 0

    def test_page_beyond_range(self, sample_items):
        result = get_page(sample_items, page=99, per_page=10)
        assert result['items'] == []

    def test_negative_page(self, sample_items):
        result = get_page(sample_items, page=-1, per_page=10)
        assert result['page'] == 1  # Should normalize to 1


class TestGetAllPaginated:
    def test_correct_page_count(self, sample_items):
        pages = get_all_paginated(sample_items, per_page=10)
        assert len(pages) == 3

    def test_all_items_present(self, sample_items):
        pages = get_all_paginated(sample_items, per_page=10)
        all_items = [item for page in pages for item in page]
        assert sorted(all_items) == sample_items
