import { Icon } from "./Icon.jsx";

// Champ de formulaire avec icône, libellé flottant et message d'erreur.
export default function Champ({
  id,
  label,
  icone,
  erreur,
  as = "input",
  options = [],
  className = "",
  children,
  ...props
}) {
  const estSelect = as === "select";
  const rempli = estSelect && Boolean(props.value);

  return (
    <div className={`champ ${erreur ? "a-erreur" : ""} ${rempli ? "rempli" : ""} ${className}`.trim()}>
      <div className="champ-boite">
        {icone && (
          <span className="champ-icone" aria-hidden="true">
            <Icon name={icone} width="18" height="18" />
          </span>
        )}

        {estSelect ? (
          <select id={id} {...props}>
            <option value="" disabled />
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input id={id} placeholder=" " {...props} />
        )}

        <label htmlFor={id}>{label}</label>

        {estSelect && (
          <span className="champ-chevron" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        )}

        {children}
      </div>

      {erreur && (
        <p className="champ-erreur" id={`${id}-erreur`} role="alert">
          {erreur}
        </p>
      )}
    </div>
  );
}
