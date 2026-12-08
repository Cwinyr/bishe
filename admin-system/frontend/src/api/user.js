import request from "@/utils/request";

export function getUsers() {
  return request.get("/users");
}

export function getUser(id) {
  return request.get(`/users/${id}`);
}

export function updateUser(id, data) {
  return request.put(`/users/${id}`, data);
}

export function updateUserStatus(id, status) {
  return request.put(`/users/${id}/status`, null, { params: { status } });
}

export function deleteUser(id) {
  return request.delete(`/users/${id}`);
}
