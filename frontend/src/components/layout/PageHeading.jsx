import Emblem from "../art/Emblem";

export default function PageHeading({ art, title, children }) {
  return (
    <div className="page-heading">
      <Emblem name={art} />
      <div>
        <h1>{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
