import React from 'react';

const SearchFilterBar = ({
  searchValue = '',
  onSearchChange,
  statusValue = '',
  onStatusChange,
  statusOptions = ['PUBLISHED', 'DRAFT', 'CANCELLED'],
}) => (
  <div className="search-filter-bar">
    <input
      type="search"
      name="search"
      aria-label="Search events"
      autoComplete="off"
      spellCheck={false}
      placeholder="Search by title or serial…"
      value={searchValue}
      onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
    />
    <select
      aria-label="Filter by status"
      value={statusValue}
      onChange={(e) => onStatusChange && onStatusChange(e.target.value)}
    >
      <option value="">All Statuses</option>
      {statusOptions.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  </div>
);

export default SearchFilterBar;
