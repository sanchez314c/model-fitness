"""Tests for the find_pairs function. These tests define correct behavior."""

import pytest
from pairs import find_pairs


def test_basic_pair():
    """Simple case with one pair."""
    result = find_pairs([1, 2, 3, 4, 5], 6)
    assert (1, 5) in result
    assert (2, 4) in result
    assert len(result) == 2


def test_no_pairs():
    """No pairs sum to target."""
    result = find_pairs([1, 2, 3], 100)
    assert result == []


def test_single_element():
    """Single element cannot form a pair."""
    result = find_pairs([5], 10)
    assert result == []


def test_empty_list():
    """Empty list has no pairs."""
    result = find_pairs([], 0)
    assert result == []


def test_no_self_pairing():
    """An element should NOT pair with itself at the same index.
    [5] with target 10 should return [] because there's only one 5.
    [5, 5] with target 10 should return [(5, 5)] because there are two 5s.
    """
    result = find_pairs([5], 10)
    assert result == [], "Single 5 should not self-pair to make 10"


def test_duplicate_values():
    """Two elements with the same value CAN pair."""
    result = find_pairs([5, 5], 10)
    assert result == [(5, 5)]


def test_no_duplicate_pairs():
    """Each unique pair should appear exactly once."""
    result = find_pairs([1, 4, 4, 1], 5)
    assert result == [(1, 4)]
    assert len(result) == 1


def test_negative_numbers():
    """Works with negative numbers."""
    result = find_pairs([-1, 0, 1, 2, -2], 0)
    assert (-2, 2) in result
    assert (-1, 1) in result
    assert len(result) == 2


def test_zero_target():
    """Target of 0 with matching negatives."""
    result = find_pairs([-3, 3, -3, 3], 0)
    assert result == [(-3, 3)]


def test_all_same_values():
    """All elements the same, target is double."""
    result = find_pairs([3, 3, 3, 3], 6)
    assert result == [(3, 3)]


def test_large_numbers():
    """Works with large numbers."""
    result = find_pairs([1000000, 999999, 1], 1000001)
    assert (1, 1000000) in result
    assert len(result) == 1
