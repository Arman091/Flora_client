import {
  getProductsSuccess,
  getProductsFail,
  getProductsRequest,
  getProductRequest,
  getProductSuccess,
  getProductFail,
} from "../reducers/productReducer";

import axios from "axios";
import { URL } from "../../lib/config";
import { getProducts } from "../../service/products";

// Supports both the legacy array response and the current
// { code, message, data, pagination } response envelope.
const normalizeProducts = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const fetchProducts = (params, signal) => async (dispatch) => {
  try {
    dispatch(getProductsRequest());
    const response = await getProducts(params, signal);
    dispatch(getProductsSuccess(normalizeProducts(response)));
  } catch (error) {
    if (signal?.aborted) return;
    dispatch(getProductsFail(error.message));
  }
};

export const getAllProducts = (signal) => fetchProducts({}, signal);

export const searchProducts = (query, signal) =>
  fetchProducts({ search: query }, signal);

export const getProductDetail = (id) => async (dispatch) => {
  try {
    dispatch(getProductRequest());
    const { data } = await axios.get(`${URL}/product/${id}`);

    dispatch(getProductSuccess(data));
  } catch (error) {
    dispatch(getProductFail(error.message));
  }
};
