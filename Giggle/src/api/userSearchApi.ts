import api from './api';

export const searchUsers = async (query: string, skip = 0, take = 20) => {
  console.log("searchUsers called with query:", query);
  const response = await api.get(`/users/search?q=${encodeURIComponent(query)}&skip=${skip}&take=${take}`);
  return response.data;
}; 