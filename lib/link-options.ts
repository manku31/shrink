export type LinkSort = "newest" | "oldest" | "most" | "least" | "az";
export type LinkFilter = "all" | "clicked" | "unclicked";
export const LINK_SORTS: { value: LinkSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "most", label: "Most clicks" },
  { value: "least", label: "Fewest clicks" },
  { value: "az", label: "Name A–Z" },
];
export const LINK_FILTERS: { value: LinkFilter; label: string }[] = [
  { value: "all", label: "All links" },
  { value: "clicked", label: "With clicks" },
  { value: "unclicked", label: "No clicks yet" },
];
export const LINKS_PAGE_SIZE = 20;

// ---- Admin: users list ----
export type UserSort = "newest" | "oldest" | "az" | "links" | "clicks";
export type UserFilter = "all" | "admin" | "user";
export const USER_SORTS: { value: UserSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "az", label: "Username A–Z" },
  { value: "links", label: "Most links" },
  { value: "clicks", label: "Most clicks" },
];
export const USER_FILTERS: { value: UserFilter; label: string }[] = [
  { value: "all", label: "All roles" },
  { value: "admin", label: "Admins" },
  { value: "user", label: "Users" },
];
export const USERS_PAGE_SIZE = 20;

// ---- Admin: links list (adds sorting by owner) ----
export const ADMIN_LINK_SORTS: { value: LinkSort | "owner"; label: string }[] = [
  ...LINK_SORTS,
  { value: "owner", label: "Owner A–Z" },
];
