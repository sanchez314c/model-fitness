"""
Find all unique pairs of numbers in a list that sum to a target value.
Returns a list of tuples, each containing a pair of numbers.
Pairs should be unique - (1, 4) and (4, 1) count as the same pair.
No element should be paired with itself (same index).
"""


def find_pairs(nums: list[int], target: int) -> list[tuple[int, int]]:
    """
    Find all unique pairs of numbers that sum to the target.

    Args:
        nums: List of integers
        target: Target sum value

    Returns:
        List of tuples, each containing a pair that sums to target
    """
    pairs = []
    seen = set()

    for i in range(len(nums)):
        # BUG: This should be range(i+1, len(nums)) to avoid duplicates.
        # Starting from i instead of i+1 means the element pairs with itself
        # when nums[i] + nums[i] == target, and produces duplicate pairs
        # like (1, 4) and (4, 1) since both (i,j) and (j,i) are visited.
        for j in range(i, len(nums)):
            if nums[i] + nums[j] == target:
                pair = (min(nums[i], nums[j]), max(nums[i], nums[j]))
                if pair not in seen:
                    seen.add(pair)
                    pairs.append(pair)

    return sorted(pairs)
