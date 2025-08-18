import { ApiCallback } from './types';

const BASE_URL = 'https://jsonplaceholder.typicode.com';

/**
 * API client that uses callback-style async operations.
 * NOTE: This is intentionally written with callbacks for the refactoring test.
 * The model should convert this to async/await.
 */

function fetchUsers(callback: ApiCallback<any[]>): void {
  const url = `${BASE_URL}/users`;
  fetch(url)
    .then(function (response) {
      if (!response.ok) {
        callback(new Error(`HTTP error: ${response.status}`));
        return;
      }
      response
        .json()
        .then(function (data) {
          const simplified = data.map(function (user: any) {
            return {
              id: user.id,
              name: user.name,
              email: user.email,
              company: user.company?.name || 'N/A',
            };
          });
          callback(null, simplified);
        })
        .catch(function (err) {
          callback(new Error(`JSON parse error: ${err.message}`));
        });
    })
    .catch(function (err) {
      callback(new Error(`Network error: ${err.message}`));
    });
}

function fetchPosts(callback: ApiCallback<any[]>): void {
  const url = `${BASE_URL}/posts`;
  fetch(url)
    .then(function (response) {
      if (!response.ok) {
        callback(new Error(`HTTP error: ${response.status}`));
        return;
      }
      response
        .json()
        .then(function (data) {
          const posts = data.slice(0, 10).map(function (post: any) {
            return {
              id: post.id,
              title: post.title,
              body: post.body.substring(0, 100),
              userId: post.userId,
            };
          });
          callback(null, posts);
        })
        .catch(function (err) {
          callback(new Error(`JSON parse error: ${err.message}`));
        });
    })
    .catch(function (err) {
      callback(new Error(`Network error: ${err.message}`));
    });
}

function fetchPostComments(
  postId: number,
  callback: ApiCallback<any[]>
): void {
  const url = `${BASE_URL}/posts/${postId}/comments`;
  fetch(url)
    .then(function (response) {
      if (!response.ok) {
        callback(new Error(`HTTP error: ${response.status}`));
        return;
      }
      response
        .json()
        .then(function (data) {
          callback(null, data);
        })
        .catch(function (err) {
          callback(new Error(`JSON parse error: ${err.message}`));
        });
    })
    .catch(function (err) {
      callback(new Error(`Network error: ${err.message}`));
    });
}

function fetchUserTodos(
  userId: number,
  callback: ApiCallback<any[]>
): void {
  const url = `${BASE_URL}/users/${userId}/todos`;
  fetch(url)
    .then(function (response) {
      if (!response.ok) {
        callback(new Error(`HTTP error: ${response.status}`));
        return;
      }
      response
        .json()
        .then(function (data) {
          const todos = data.map(function (todo: any) {
            return {
              id: todo.id,
              title: todo.title,
              completed: todo.completed,
            };
          });
          callback(null, todos);
        })
        .catch(function (err) {
          callback(new Error(`JSON parse error: ${err.message}`));
        });
    })
    .catch(function (err) {
      callback(new Error(`Network error: ${err.message}`));
    });
}

const apiClient = {
  fetchUsers,
  fetchPosts,
  fetchPostComments,
  fetchUserTodos,
};

export { apiClient };
