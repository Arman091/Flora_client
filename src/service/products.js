import { api } from "./api-methods";

export const getProducts = (params = {}, signal) =>
  api.get("/products", params, {}, signal);
