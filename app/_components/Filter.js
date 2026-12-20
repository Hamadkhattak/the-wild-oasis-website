"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

function Filter({ filter }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const activeFilter = searchParams.get("capacity") ?? "all";

  function handleFilter(filter) {
    // web api to interact with the search params can become really handy when there are multiple search paramaters but required for this recipe
    const params = new URLSearchParams(searchParams);
    // it only builds the url and not change it, for that we need to do another thing
    params.set("capacity", filter);
    // this router will allow us to do progamatic navigation in next.js
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }
  return (
    <div>
      <Button
        filter="all"
        activeFilter={activeFilter}
        handleFilter={handleFilter}
      >
        all cabins
      </Button>
      <Button
        filter="small"
        activeFilter={activeFilter}
        handleFilter={handleFilter}
      >
        1&mdash;3 guests
      </Button>
      <Button
        filter="medium"
        activeFilter={activeFilter}
        handleFilter={handleFilter}
      >
        4&mdash;7 guests
      </Button>
      <Button
        filter="large"
        activeFilter={activeFilter}
        handleFilter={handleFilter}
      >
        8&mdash;12 guests
      </Button>
    </div>
  );
}

function Button({ handleFilter, activeFilter, filter, children }) {
  return (
    <button
      className={`px-5 py-2 hover:bg-primary-700 ${
        filter === activeFilter ? "bg-primary-700 text-primary-50" : ""
      }`}
      onClick={() => handleFilter(filter)}
    >
      {children}
    </button>
  );
}

export default Filter;
