import request from "@/utils/request";

export function getNodes() {
  return request.get("/pipeline/nodes");
}

export function getNode(id) {
  return request.get(`/pipeline/nodes/${id}`);
}

export function addNode(data) {
  return request.post("/pipeline/nodes", data);
}

export function updateNode(id, data) {
  return request.put(`/pipeline/nodes/${id}`, data);
}

export function deleteNode(id) {
  return request.delete(`/pipeline/nodes/${id}`);
}

export function getNearbyNodes(lng, lat, radius = 500) {
  return request.get("/pipeline/nodes/nearby", { params: { lng, lat, radius } });
}

export function getConduits() {
  return request.get("/pipeline/conduits");
}

export function getConduit(id) {
  return request.get(`/pipeline/conduits/${id}`);
}

export function addConduit(data) {
  return request.post("/pipeline/conduits", data);
}

export function updateConduit(id, data) {
  return request.put(`/pipeline/conduits/${id}`, data);
}

export function deleteConduit(id) {
  return request.delete(`/pipeline/conduits/${id}`);
}

export function getPipelineStats() {
  return request.get("/pipeline/stats");
}
