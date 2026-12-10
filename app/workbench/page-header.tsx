export default function PageHeader({
  title,
  lede,
  action,
}: {
  title: string;
  lede: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="wb-page-header">
      <div>
        <h1 className="wb-page-title">{title}</h1>
        <p className="wb-page-lede">{lede}</p>
      </div>
      {action ? <div className="wb-page-action">{action}</div> : null}
    </header>
  );
}
