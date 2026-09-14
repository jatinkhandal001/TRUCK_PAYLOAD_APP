import { Search } from "lucide-react";

export default function SearchBar({ value, onChange, placeholder = "Search trucks..." }) {
  return (
    <div className="search-bar" style={{ position: "relative" }}>
      <Search
        size={16}
        style={{
          position: "absolute",
          left: 12,
          top: "50%",
          transform: "translateY(-50%)",
          color: "var(--color-steel)",
        }}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ paddingLeft: "2.2em" }}
      />
    </div>
  );
}
