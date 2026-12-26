import { Search } from "lucide-react";
import { Box, TextInput, Toggle } from "../../ui";
import { DecisionList } from "../blocks";
import { useWorkspace } from "../context";

export function DecisionsView() {
  const { uid, all, missed, nameOf, filter, setFilter, query, setQuery } =
    useWorkspace();
  const items = all.filter(
    (item) =>
      (filter === "Open"
        ? !item.outcome
        : filter === "Mine"
          ? item.author === uid
          : filter === "Closed"
            ? !!item.outcome
            : filter === "Unassigned"
              ? missed.includes(item)
              : true) &&
      [item.ask, item.skill, nameOf(item.author)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <Box className="block">
      <div className="tools">
        <div className="filters">
          {["Open", "Mine", "Unassigned", "Closed", "All"].map((x) => (
            <Toggle key={x} pressed={filter === x} onClick={() => setFilter(x)}>
              {x}
            </Toggle>
          ))}
        </div>
        <label className="search">
          <Search />
          <TextInput
            aria-label="Search decisions"
            variant="unstyled"
            placeholder="Search decisions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <DecisionList items={items} empty="No decisions match this view." />
    </Box>
  );
}
