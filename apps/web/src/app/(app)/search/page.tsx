import { Search } from "lucide-react";

type PageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function SearchPage({ searchParams }: PageProps) {
  const { q } = await searchParams;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Search</h1>
          <p className="sub">Issues and pages, including Japanese text.</p>
        </div>
      </div>
      <div className="card card--wide" style={{ marginBottom: "var(--space-6)" }}>
        <label className="field" htmlFor="search-page-input">
          <span className="label">Search query</span>
          <input
            className="input"
            defaultValue={q ?? ""}
            id="search-page-input"
            key={q ?? ""}
            placeholder="Try “請求書”, “login”, or project:DEMO"
            type="search"
          />
        </label>
      </div>
      <div className="empty">
        <div className="empty-mark">
          <Search className="nav-icon" aria-hidden="true" />
        </div>
        <strong>Search indexing arrives in Sprint 6</strong>
        <p className="card-copy" style={{ maxWidth: 440, marginInline: "auto" }}>
          The schema already includes tokenized search columns and trigram indexes for both issues
          and pages.
        </p>
      </div>
    </>
  );
}
