import api, { API_URL } from './client';

/** Fetch one page of the feed. */
export const fetchFeed = ({ sort, author, q, cursor, limit = 10, signal }) =>
  api
    .get('/posts', { params: { sort, author, q: q || undefined, cursor: cursor || undefined, limit }, signal })
    .then((r) => r.data);

/** Create a post from text and/or an image Blob. */
export const createPost = ({ text, image }) => {
  const form = new FormData();
  if (text) form.append('text', text);
  if (image) form.append('image', image, image.name || 'image.jpg');
  return api.post('/posts', form).then((r) => r.data.post);
};

export const deletePost = (id) => api.delete(`/posts/${id}`).then((r) => r.data);

export const likePost = (id) => api.post(`/posts/${id}/like`).then((r) => r.data);
export const unlikePost = (id) => api.delete(`/posts/${id}/like`).then((r) => r.data);
export const fetchLikes = (id) => api.get(`/posts/${id}/likes`).then((r) => r.data.likes);

export const fetchComments = (id) => api.get(`/posts/${id}/comments`).then((r) => r.data.comments);
export const addComment = (id, text) => api.post(`/posts/${id}/comments`, { text }).then((r) => r.data);
export const deleteComment = (postId, commentId) =>
  api.delete(`/posts/${postId}/comments/${commentId}`).then((r) => r.data);

export const postImageUrl = (id) => `${API_URL}/api/posts/${id}/image`;
