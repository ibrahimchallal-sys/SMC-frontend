import { useEffect, useState } from "react";

/**
 * Composant minimaliste pour gérer le temps sans re-render le dashboard entier.
 */
export default function Timer({ onTick }) {
  useEffect(() => {
    const t = setInterval(() => onTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [onTick]);
  return null;
}
