const NAV = [
  ['terminal', 'Analysis', 'M4 17l5-5 4 3 7-8M16 7h4v4'],
  ['watchlist', 'Watchlist', 'M6 4h12v16l-6-4-6 4z'],
  ['signals', 'Signals', 'M3 12h4l3-7 4 14 3-7h4'],
  ['eval', 'Evaluation', 'M4 19V9m8 10V5m8 14V12'],
  ['reports', 'Reports', 'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6'],
];
function Icon({ path }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="19"
      height="19"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}
export default function Sidebar({
  collapsed,
  onToggle,
  activeView,
  onViewChange,
  onLogout,
  onOpenHelp,
}) {
  return (
    <aside className="sidebar workspace-sidebar">
      <div className="workspace-brand">
        <span className="workspace-mark" aria-hidden="true">
          <Icon path="M4 17l5-6 4 3 7-9M16 5h4v4" />
        </span>
        {!collapsed && (
          <div className="workspace-brand-copy">
            <strong>FinSight</strong>
            <small>Research workspace</small>
          </div>
        )}
        <button
          className="workspace-icon workspace-collapse"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggle}
        >
          {collapsed ? '›' : '‹'}
        </button>
      </div>
      <nav aria-label="Workspace" className="workspace-nav">
        {NAV.map(([id, label, path]) => (
          <button
            type="button"
            key={id}
            title={label}
            aria-current={activeView === id ? 'page' : undefined}
            aria-label={label}
            className={`workspace-nav-item ${activeView === id ? 'selected' : ''}`}
            onClick={() => onViewChange(id)}
          >
            <Icon path={path} />
            {!collapsed && <span>{label}</span>}
          </button>
        ))}
      </nav>
      <div className="workspace-nav-footer">
        <button
          className="workspace-nav-item"
          type="button"
          aria-label="Help"
          title="Help"
          onClick={onOpenHelp}
        >
          <Icon path="M9 9a3 3 0 116 0c0 2-3 2-3 5m0 3h.01M12 22a10 10 0 110-20 10 10 0 010 20" />
          {!collapsed && <span>Help</span>}
        </button>
        <button
          className="workspace-nav-item"
          type="button"
          aria-label="Sign out"
          title="Sign out"
          onClick={onLogout}
        >
          <Icon path="M9 4H4v16h5m0-8h11m-4-4 4 4-4 4" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}
