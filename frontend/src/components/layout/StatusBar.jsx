export default function StatusBar({ brief }) {
  const conflicts = Array.isArray(brief?.conflicts) ? brief.conflicts : null;
  const sources = brief?.confidence;
  return (
    <footer className="statusbar workspace-statusbar">
      <span>FinSight · Equity research</span>
      {brief && (
        <span>
          {conflicts
            ? `${conflicts.length} conflict${conflicts.length === 1 ? '' : 's'} reported`
            : 'Conflict status not reported'}
          {Number.isFinite(sources?.sources_available) && Number.isFinite(sources?.sources_total)
            ? ` · ${sources.sources_available}/${sources.sources_total} sources available or cached`
            : ''}
        </span>
      )}
    </footer>
  );
}
