// User service - demonstrates extensive use of the existing utilities
// New features should follow this pattern and reuse utils/

import { slugify, truncate, capitalize } from '../utils/string';
import { formatDate, parseISO, relativeTime } from '../utils/date';
import { isEmail, isStrongPassword, sanitizeHTML, isUUID } from '../utils/validation';
import { fetchJSON, retryFetch, buildURL, FetchResult } from '../utils/http';

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  slug: string;
  bio: string;
  createdAt: string;
  lastActive: string;
}

export interface UserSummary {
  displayName: string;
  shortBio: string;
  memberSince: string;
  lastSeen: string;
}

const API_BASE = process.env.API_URL || 'http://localhost:3000/api';

export async function getUserProfile(userId: string): Promise<FetchResult<UserProfile>> {
  if (!isUUID(userId)) {
    return { ok: false, status: 400, data: null, error: 'Invalid user ID format' };
  }

  const url = buildURL(`${API_BASE}/users/${userId}`);
  return retryFetch<UserProfile>(url);
}

export async function searchUsers(
  query: string,
  page: number = 1,
  limit: number = 20
): Promise<FetchResult<UserProfile[]>> {
  const url = buildURL(`${API_BASE}/users/search`, {
    q: query,
    page,
    limit,
  });
  return fetchJSON<UserProfile[]>(url);
}

export async function createUserProfile(
  displayName: string,
  email: string,
  password: string,
  bio: string
): Promise<FetchResult<UserProfile>> {
  // Validate using existing utilities
  if (!isEmail(email)) {
    return { ok: false, status: 400, data: null, error: 'Invalid email address' };
  }

  if (!isStrongPassword(password)) {
    return {
      ok: false,
      status: 400,
      data: null,
      error: 'Password must be at least 8 chars with uppercase, lowercase, number, and special character',
    };
  }

  const sanitizedBio = sanitizeHTML(bio);
  const userSlug = slugify(displayName);

  return fetchJSON<UserProfile>(`${API_BASE}/users`, {
    method: 'POST',
    body: {
      displayName: capitalize(displayName.trim()),
      email,
      password,
      slug: userSlug,
      bio: sanitizedBio,
    },
  });
}

export function formatUserSummary(profile: UserProfile): UserSummary {
  const createdDate = parseISO(profile.createdAt);
  const lastActiveDate = parseISO(profile.lastActive);

  return {
    displayName: capitalize(profile.displayName),
    shortBio: truncate(profile.bio, 100),
    memberSince: createdDate ? formatDate(createdDate, 'YYYY-MM-DD') : 'unknown',
    lastSeen: lastActiveDate ? relativeTime(lastActiveDate) : 'never',
  };
}

export async function updateUserBio(
  userId: string,
  newBio: string
): Promise<FetchResult<UserProfile>> {
  if (!isUUID(userId)) {
    return { ok: false, status: 400, data: null, error: 'Invalid user ID format' };
  }

  const sanitizedBio = sanitizeHTML(newBio);

  return fetchJSON<UserProfile>(`${API_BASE}/users/${userId}`, {
    method: 'PATCH',
    body: { bio: sanitizedBio },
  });
}
