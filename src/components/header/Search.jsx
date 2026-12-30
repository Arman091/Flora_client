import React, { useState } from "react";
import { useDispatch } from "react-redux";
import {
  getAllProducts,
  searchProducts,
} from "../../redux/actions/productAction";
import { useDebounceHandler } from "../../shared/helpers";
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_QUERY_MAX_LENGTH,
} from "../../constants/constants";

const Search = () => {
  const [query, setQuery] = useState("");
  const dispatch = useDispatch();

  const debouncedSearch = useDebounceHandler((value, controller) => {
    const trimmedQuery = value.trim();

    if (trimmedQuery) {
      dispatch(searchProducts(trimmedQuery, controller.signal));
    } else {
      dispatch(getAllProducts(controller.signal));
    }
  }, SEARCH_DEBOUNCE_MS);

  const handleChange = (event) => {
    const value = event.target.value;
    setQuery(value);
    debouncedSearch(value);
  };

  return (
    <input
      type="search"
      aria-label="Search products"
      placeholder="Search products"
      value={query}
      maxLength={SEARCH_QUERY_MAX_LENGTH}
      onChange={handleChange}
      className="h-field w-full max-w-[360px] min-w-[160px] rounded-md border border-search-border bg-search-bg px-3 text-sm text-text-primary placeholder:text-text-muted focus:border-focus focus:outline-none focus:ring-1 focus:ring-focus"
    />
  );
};
export default Search;
