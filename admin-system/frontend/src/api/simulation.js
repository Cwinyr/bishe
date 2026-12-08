import request from "@/utils/request";

export function getSimulations() {
  return request.get("/simulations");
}

export function getSimulation(id) {
  return request.get(`/simulations/${id}`);
}

export function deleteSimulation(id) {
  return request.delete(`/simulations/${id}`);
}

export function getSimulationStats() {
  return request.get("/simulations/stats");
}
